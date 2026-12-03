/** Persist journal, fence, then profile flush before remote calls. Crashes may leave a non-authoritative stale journal; a fence without a journal requires destination evidence before release. */
import { randomUUID } from 'node:crypto'
import { getManagedTavrodFenceEnvironmentId } from '../../../shared/remote-runtime/ssh/managed-tavrod-ssh-owner'
import type { TavrodMigrationBlocker } from '../../../shared/tavrod-migration/tavrod-migration-preflight'
import {
  TAVROD_MIGRATION_SOURCE_CUTOVER_VERSION,
  type TavrodMigrationSourceCutover
} from '../../../shared/tavrod-migration/tavrod-migration-source-cutover'
import type { SshTarget } from '../../../shared/remote-runtime/ssh/ssh-types'
import { assertTavrodMigrationRequestFits } from '../../managed-server/migration/catalog/tavrod-migration-request-budget'
import { createTavrodMigrationManifest } from '../../persistence/migrating-tavrod-catalog/source/catalog/tavrod-migration-manifest-export'
import {
  findTavrodMigrationSourceCutoverForTarget,
  removeTavrodMigrationSourceCutover,
  writeTavrodMigrationSourceCutover
} from '../../persistence/migrating-tavrod-catalog/cutover-journals/tavrod-migration-cutover-journal'
import {
  confirmTavrodMigrationTerminalsUnderFence,
  type TavrodMigrationTerminalVerdict
} from './tavrod-migration-terminal-gate'
import type { SshTargetTavrodClaims } from '../targets/ssh-target-tavrod-claims'
import {
  isBlockingTavrodMigrationBlocker,
  preflightTavrodMigrationExport,
  type TavrodMigrationPreflightStore
} from '../targets/ssh-target-tavrod-preflight'
import { tavrodMigrationRefusalReason } from '../../managed-server/migration/cutover/tavrod-migration-refusal-reason'
import {
  preservesTavrodMigrationBridgedPanes,
  type TavrodMigrationPaneLeasePredicate
} from './tavrod-migration-bridged-panes'

export const TAVROD_MIGRATION_LEAVE_BEHIND_TERMINALS = 'tavrod_migration_leave_behind_terminals'
export const TAVROD_MIGRATION_LEAVE_BEHIND_TERMINALS_REASON =
  'Move anyway needs every terminal on this host closed first, and Tavro could not confirm they all exited. Close them, or end them on the host, then connect again.'

export type TavrodMigrationFenceState =
  | { state: 'none' }
  | { state: 'fenced'; cutover: TavrodMigrationSourceCutover }
  /** Empty-host deploys record provisioning intent instead of a migration journal. */
  | { state: 'owned-by-deploy'; environmentId: string }
  /** Unexplained ownership requires recovery, never automatic release. */
  | { state: 'fenced-unverifiable'; environmentId: string }
  /** Stale journals grant no staging authority. */
  | { state: 'stale-journal'; cutover: TavrodMigrationSourceCutover }

/** Throws when the journal cannot be read: an unreadable record keeps the host fenced. */
export function resolveTavrodMigrationFence(
  userDataPath: string,
  target: SshTarget
): TavrodMigrationFenceState {
  const cutover = findTavrodMigrationSourceCutoverForTarget(userDataPath, target.id)
  const ownerEnvironmentId = getManagedTavrodFenceEnvironmentId(target)
  if (cutover) {
    return ownerEnvironmentId === cutover.destinationEnvironmentId &&
      target.generation === cutover.sshTargetGeneration
      ? { state: 'fenced', cutover }
      : { state: 'stale-journal', cutover }
  }
  if (!ownerEnvironmentId) {
    return { state: 'none' }
  }
  return target.tavrodProvisioning
    ? { state: 'owned-by-deploy', environmentId: ownerEnvironmentId }
    : { state: 'fenced-unverifiable', environmentId: ownerEnvironmentId }
}

export type TavrodMigrationFenceResult =
  | { outcome: 'fenced'; cutover: TavrodMigrationSourceCutover; resumed: boolean }
  | {
      outcome: 'refused'
      verdict: 'live' | 'unverifiable'
      code: string
      reason: string
      blockers?: TavrodMigrationBlocker[]
    }

export async function fenceTavrodMigrationSource(args: {
  userDataPath: string
  store: TavrodMigrationPreflightStore
  claims: SshTargetTavrodClaims
  targetId: string
  destinationEnvironmentId: string
  destinationName: string
  terminalProof: TavrodMigrationTerminalVerdict
  isBridgedPaneLease?: TavrodMigrationPaneLeasePredicate
  now?: () => Date
  signal?: AbortSignal
}): Promise<TavrodMigrationFenceResult> {
  const target = args.store.getSshTarget(args.targetId)
  if (!target) {
    return refuse('unverifiable', 'tavrod_migration_target_not_found', 'The SSH host is gone.')
  }
  const existing = resolveTavrodMigrationFence(args.userDataPath, target)
  if (existing.state === 'fenced') {
    return existing.cutover.destinationEnvironmentId === args.destinationEnvironmentId
      ? { outcome: 'fenced', cutover: existing.cutover, resumed: true }
      : refuse('live', 'tavrod_migration_in_progress', 'Another migration holds this SSH host.')
  }
  if (existing.state !== 'none') {
    return refuse(
      'unverifiable',
      `tavrod_migration_${existing.state.replaceAll('-', '_')}`,
      fenceStateReason(existing)
    )
  }
  const proof = args.terminalProof
  if (proof.verdict !== 'exited' && proof.verdict !== 'bridged') {
    return refuse(proof.verdict, 'tavrod_migration_terminals', proof.reason)
  }
  const preflight = preflightTavrodMigrationExport(
    args.store,
    target.id,
    undefined,
    proof.verdict === 'bridged' ? proof.bridgedPtyIds : []
  )
  if (!preflight.claimable) {
    return {
      ...refuse(
        // Only a proven blocker reads live; one that is merely unanswered stays unverifiable.
        preflight.blockers
          .filter(isBlockingTavrodMigrationBlocker)
          .every((blocker) => blocker.category === 'live-or-unverifiable')
          ? 'unverifiable'
          : 'live',
        'tavrod_migration_preflight_blocked',
        tavrodMigrationRefusalReason(preflight.blockers)
      ),
      blockers: preflight.blockers
    }
  }
  const generation = args.claims.ensureGeneration(target.id)
  const now = (args.now ?? (() => new Date()))().toISOString()
  const manifest = createTavrodMigrationManifest(
    args.store,
    { ...target, generation },
    { migrationId: randomUUID(), destinationEnvironmentId: args.destinationEnvironmentId }
  )
  if (
    proof.verdict === 'bridged' &&
    target.managedServerLeaveBehind &&
    !preservesTavrodMigrationBridgedPanes(
      manifest.payload,
      args.store.getSshRemotePtyLeases(target.id),
      proof.bridgedPtyIds,
      args.isBridgedPaneLease
    )
  ) {
    return refuse(
      proof.relayVerdict,
      TAVROD_MIGRATION_LEAVE_BEHIND_TERMINALS,
      TAVROD_MIGRATION_LEAVE_BEHIND_TERMINALS_REASON
    )
  }
  // Reject before journaling so an unsendable manifest cannot pin the fence.
  assertTavrodMigrationRequestFits({ manifest })
  const cutover: TavrodMigrationSourceCutover = {
    version: TAVROD_MIGRATION_SOURCE_CUTOVER_VERSION,
    migrationId: manifest.migrationId,
    phase: 'source-fenced',
    startedAt: now,
    updatedAt: now,
    destinationEnvironmentId: args.destinationEnvironmentId,
    destinationName: args.destinationName,
    sshTargetId: target.id,
    sshTargetGeneration: generation,
    manifestSha256: manifest.manifestSha256,
    provenPtyIds: proof.verdict === 'exited' ? proof.provenPtyIds : [],
    ...(proof.verdict === 'bridged' ? { bridgedPtyIds: proof.bridgedPtyIds } : {}),
    // Capture before commit; this journaled export is the evidence of what the destination receives.
    manifest
  }
  writeTavrodMigrationSourceCutover(args.userDataPath, cutover)
  args.claims.fenceForMigration(target.id, args.destinationEnvironmentId, generation)
  await args.claims.flush(args.signal)
  // Recheck under fence for terminals started after the original proof.
  const underFence = confirmTavrodMigrationTerminalsUnderFence(
    args.store,
    target.id,
    args.terminalProof
  )
  if (underFence.verdict !== 'exited' && underFence.verdict !== 'bridged') {
    await releaseUnstagedFence(args, cutover)
    return refuse(underFence.verdict, 'tavrod_migration_terminals', underFence.reason)
  }
  return { outcome: 'fenced', cutover, resumed: false }
}

type FenceReleaseArgs = { userDataPath: string; claims: SshTargetTavrodClaims; signal?: AbortSignal }

async function releaseUnstagedFence(
  args: FenceReleaseArgs,
  cutover: TavrodMigrationSourceCutover
): Promise<void> {
  if (cutover.phase !== 'source-fenced') {
    throw new Error('tavrod_migration_fence_release_after_stage')
  }
  await releaseTavrodMigrationFence(args, cutover)
}

/** Drop owner before journal so an interrupted release leaves a harmless stale journal, never unexplained ownership. */
export async function releaseTavrodMigrationFence(
  args: FenceReleaseArgs,
  cutover: TavrodMigrationSourceCutover
): Promise<void> {
  args.claims.release(cutover.sshTargetId, cutover.destinationEnvironmentId)
  await args.claims.flush(args.signal)
  removeTavrodMigrationSourceCutover(args.userDataPath, cutover.migrationId)
}

/** Unregistered destinations could stage nothing; registered destinations must prove durable abort instead. */
export async function releaseUndeployedMigrationFence(args: {
  userDataPath: string
  claims: SshTargetTavrodClaims
  targetId: string
  isDestinationRegistered: (environmentId: string) => boolean | Promise<boolean>
  signal?: AbortSignal
}): Promise<'released' | 'none'> {
  const cutover = findTavrodMigrationSourceCutoverForTarget(args.userDataPath, args.targetId)
  if (!cutover) {
    return 'none'
  }
  if (await args.isDestinationRegistered(cutover.destinationEnvironmentId)) {
    throw new Error('tavrod_migration_destination_registered')
  }
  await releaseUnstagedFence(args, cutover)
  return 'released'
}

function fenceStateReason(state: TavrodMigrationFenceState): string {
  switch (state.state) {
    case 'owned-by-deploy':
      return 'Tavro already runs on this SSH host.'
    case 'fenced-unverifiable':
      return 'This SSH host is held for a migration whose record is missing. Recover it from this host’s Tavro server first.'
    case 'stale-journal':
      return 'A migration record names this SSH host but its fence is gone. Resolve that migration first.'
    case 'fenced':
    case 'none':
      return 'This SSH host is not in a state a migration can start from.'
  }
}

function refuse(
  verdict: 'live' | 'unverifiable',
  code: string,
  reason: string
): Extract<TavrodMigrationFenceResult, { outcome: 'refused' }> {
  return { outcome: 'refused', verdict, code, reason }
}
