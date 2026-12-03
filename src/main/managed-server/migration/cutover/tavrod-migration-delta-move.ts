/** Journal only additions made after conversion to the same server; retain the full journal chain and source rows. Stage conflicts leave the changed mark and source intact; uncertain outcomes keep the journal for resume. */
import {
  TAVROD_MIGRATION_SOURCE_CUTOVER_VERSION,
  type TavrodMigrationSourceCutover
} from '../../../../shared/tavrod-migration/tavrod-migration-source-cutover'
import type { TavrodDeltaMoveResult } from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import { recordManagedTavrodMigration } from '../../../../shared/remote-runtime/host-store/runtime-environment-managed-tavrod-store'
import type { KnownRuntimeEnvironment } from '../../../../shared/remote-runtime/host-catalog/runtime-environments'
import type { SshTarget } from '../../../../shared/remote-runtime/ssh/ssh-types'
import type { Store } from '../../../persistence/loading-store/store'
import {
  abortTavrodMigrationCutover,
  commitTavrodMigrationDestination,
  type TavrodMigrationCutoverContext,
  type TavrodMigrationDestinationCatalog
} from './tavrod-migration-cutover-coordinator'
import {
  findTavrodMigrationSourceCutoverForTarget,
  listTavrodMigrationCutoverChainForTarget,
  removeTavrodMigrationSourceCutover,
  writeTavrodMigrationSourceCutover
} from '../../../persistence/migrating-tavrod-catalog/cutover-journals/tavrod-migration-cutover-journal'
import {
  committedTavrodMigrationChain,
  tavrodDeltaSourceStore,
  planTavrodDeltaMove,
  unfinishedTavrodDelta,
  type TavrodDeltaMovePlan
} from './tavrod-migration-delta-plan'
import { assertTavrodMigrationRequestFits } from '../catalog/tavrod-migration-request-budget'
import { retainTavrodMigrationSource } from '../../../persistence/migrating-tavrod-catalog/retained-source/tavrod-migration-source-retention'
import {
  assessTavrodMigrationTerminals,
  type TavrodMigrationTerminalVerdict,
  retireProvenExitedLeases,
  type CensusHostRelayTerminals
} from '../../../ssh/migration-source/tavrod-migration-terminal-gate'
import {
  currentTavrodSourceFingerprint,
  tavrodCatalogFingerprint,
  unmovedTavrodSourceRows,
  withKeptTavrodSourceRows
} from '../../../persistence/migrating-tavrod-catalog/retained-source/tavrod-retained-source'
import { collectTavrodMigrationSourceCatalog } from '../../../persistence/migrating-tavrod-catalog/source/catalog/tavrod-source-catalog'
import type { SshTargetTavrodClaims } from '../../../ssh/targets/ssh-target-tavrod-claims'
import { tavrodMigrationRefusalReason } from './tavrod-migration-refusal-reason'
import { errorMessage } from '../../../../shared/errors/error-message'

type TavrodDeltaMoveArgs = {
  userDataPath: string
  store: Store
  claims: SshTargetTavrodClaims
  target: SshTarget
  environment: KnownRuntimeEnvironment
  /** Build the destination after opening its tunnel: re-pairing during open can replace commit credentials. */
  connectDestination: () => Promise<TavrodMigrationDestinationCatalog>
  /** Host census proves exit or identifies terminals preserved by the legacy bridge. */
  censusHost?: CensusHostRelayTerminals | null
  /** Serialize journal-through-commit with all other lifecycle changes to this host. */
  runTargetLifecycle: <T>(targetId: string, operation: () => Promise<T>) => Promise<T>
  now?: () => Date
}

export async function runTavrodDeltaMove(args: TavrodDeltaMoveArgs): Promise<TavrodDeltaMoveResult> {
  const { userDataPath, store, target } = args
  const now = args.now ?? (() => new Date())
  const plan = planTavrodDeltaMove(userDataPath, store, target, { now })
  // Capture baseline with the manifest before awaiting so both describe the same source.
  const planned = currentTavrodSourceFingerprint(store, target)
  if (!plan.resumes && plan.added.length === 0) {
    return refuse('tavrod_delta_nothing_new', 'An older build added nothing new to move.')
  }
  if (plan.blockers.length > 0) {
    return {
      ...refuse('tavrod_migration_preflight_blocked', tavrodMigrationRefusalReason(plan.blockers)),
      blockers: plan.blockers
    }
  }
  if (!plan.resumes) {
    // Reject before journaling or an unsendable delta could pin the fence permanently.
    assertTavrodMigrationRequestFits({ manifest: plan.manifest })
  }
  const terminals = await assessTavrodMigrationTerminals(store, target.id, args.censusHost)
  if (terminals.verdict !== 'exited' && terminals.verdict !== 'bridged') {
    return refuse('tavrod_migration_terminals', terminals.reason)
  }
  const settled: SettledTerminals = terminals
  retireProvenExitedLeases(store, target.id, terminals)
  return args.runTargetLifecycle(target.id, async () => {
    // Another move may have journaled or finished while waiting for the lifecycle lock.
    const changedAt = store.getSshTarget(target.id)?.tavrodFence?.sourceChangedAt
    const head = findTavrodMigrationSourceCutoverForTarget(userDataPath, target.id)
    if (!changedAt || head?.migrationId !== (plan.resumes ?? plan.head).migrationId) {
      return refuse('tavrod_delta_superseded', 'Another move of this host ran first.')
    }
    // Source remains writable before fencing; edits during census must not silently become the manifest's baseline.
    if (!plan.resumes && planned !== currentTavrodSourceFingerprint(store, target)) {
      return refuse(
        'tavrod_delta_source_changed',
        'This host changed while the move was starting. Try the move again.'
      )
    }
    const cutover = plan.resumes ?? journalDelta(args, plan, planned, settled, now)
    return commitDelta(args, plan, cutover, changedAt, now)
  })
}

type SettledTerminals = Extract<TavrodMigrationTerminalVerdict, { verdict: 'exited' | 'bridged' }>

function journalDelta(
  args: TavrodDeltaMoveArgs,
  plan: TavrodDeltaMovePlan,
  planned: string,
  terminals: SettledTerminals,
  now: () => Date
): TavrodMigrationSourceCutover {
  const timestamp = now().toISOString()
  const cutover: TavrodMigrationSourceCutover = {
    version: TAVROD_MIGRATION_SOURCE_CUTOVER_VERSION,
    migrationId: plan.manifest.migrationId,
    phase: 'source-fenced',
    startedAt: timestamp,
    updatedAt: timestamp,
    destinationEnvironmentId: plan.environmentId,
    destinationName: plan.head.destinationName,
    sshTargetId: args.target.id,
    sshTargetGeneration: plan.head.sshTargetGeneration,
    manifestSha256: plan.manifest.manifestSha256,
    provenPtyIds: terminals.verdict === 'exited' ? terminals.provenPtyIds : [],
    // COMPAT(legacy-relay-bridge): a move leaves relay terminals running for the bridge too.
    ...(terminals.verdict === 'bridged' ? { bridgedPtyIds: terminals.bridgedPtyIds } : {}),
    supersedesMigrationId: plan.head.migrationId,
    // Retained rows must match the whole source captured with this manifest.
    sourceBaselineFingerprint: planned,
    manifest: plan.manifest
  }
  writeTavrodMigrationSourceCutover(args.userDataPath, cutover)
  return cutover
}

async function commitDelta(
  args: TavrodDeltaMoveArgs,
  plan: TavrodDeltaMovePlan,
  cutover: TavrodMigrationSourceCutover,
  changedAt: string,
  now: () => Date
): Promise<TavrodDeltaMoveResult> {
  const { userDataPath, store, target } = args
  // Clear the changed mark and freeze source for the move.
  store.updateSshTarget(target.id, { tavrodFence: { environmentId: plan.environmentId } })
  await args.claims.flush()
  // Record before any new/resumed commit so rollback cannot cross the migration.
  await recordManagedTavrodMigration(userDataPath, plan.environmentId, now().toISOString())
  let destination: TavrodMigrationDestinationCatalog
  try {
    destination = await args.connectDestination()
  } catch (error) {
    // No request reached the server; keep the journal for later resume.
    await restoreChangedMark(args, cutover, changedAt)
    throw error
  }
  const context: TavrodMigrationCutoverContext = {
    userDataPath,
    store: plan.source,
    freshSource: () => tavrodDeltaSourceStore(store, target, plan.moved, cutover.manifest),
    claims: args.claims,
    destination,
    now
  }
  try {
    const committed = await commitTavrodMigrationDestination(context, cutover.migrationId)
    if (committed.phase !== 'destination-committed' && committed.phase !== 'source-retired') {
      throw new Error(`tavrod_migration_commit_not_proven:${committed.phase}`)
    }
  } catch (error) {
    const released = await releaseUncommittedDelta(args, context, cutover, changedAt)
    if (released === 'released') {
      return refuse('tavrod_delta_refused_by_server', errorMessage(error))
    }
    if (released === 'kept') {
      throw error
    }
  }
  await retainTavrodMigrationSource(userDataPath, cutover.migrationId, store, now)
  return { outcome: 'moved', migrationId: cutover.migrationId }
}

/** Release only on proven destination absence; otherwise retain journal for resume. Restore the host's changed mark either way. */
async function releaseUncommittedDelta(
  args: TavrodDeltaMoveArgs,
  context: TavrodMigrationCutoverContext,
  cutover: TavrodMigrationSourceCutover,
  changedAt: string
): Promise<'released' | 'committed' | 'kept'> {
  const restoreMark = (): Promise<void> => restoreChangedMark(args, cutover, changedAt)
  try {
    const result = await abortTavrodMigrationCutover(context, cutover.migrationId, async () => {
      // Restore the mark first so a crash during journal removal leaves a resumable marked host.
      await restoreMark()
      removeTavrodMigrationSourceCutover(args.userDataPath, cutover.migrationId)
    })
    return result.outcome === 'released' ? 'released' : 'committed'
  } catch {
    await restoreMark()
    return 'kept'
  }
}

async function restoreChangedMark(
  args: Pick<TavrodDeltaMoveArgs, 'store' | 'claims'>,
  cutover: TavrodMigrationSourceCutover,
  changedAt: string
): Promise<void> {
  args.store.updateSshTarget(cutover.sshTargetId, {
    tavrodFence: { environmentId: cutover.destinationEnvironmentId, sourceChangedAt: changedAt }
  })
  await args.claims.flush()
}

/** Keep older-build changes only in retained profile rows. */
export async function keepTavrodServerVersion(args: {
  userDataPath: string
  store: Store
  claims: SshTargetTavrodClaims
  target: SshTarget
}): Promise<void> {
  const environmentId = args.target.tavrodFence?.environmentId
  const chain = listTavrodMigrationCutoverChainForTarget(args.userDataPath, args.target.id)
  if (unfinishedTavrodDelta(chain)) {
    // Unfinished moves may already have copied rows; only commit/abort can decide.
    throw new Error('tavrod_delta_move_unfinished')
  }
  const head = committedTavrodMigrationChain(chain).at(-1)
  if (!environmentId || !args.target.tavrodFence?.sourceChangedAt || !head) {
    throw new Error('tavrod_delta_not_changed')
  }
  const current = collectTavrodMigrationSourceCatalog(args.store, args.target)
  const unmoved = unmovedTavrodSourceRows(current, committedTavrodMigrationChain(chain))
  writeTavrodMigrationSourceCutover(args.userDataPath, {
    ...withKeptTavrodSourceRows(head, unmoved),
    // Explicit reconcile accepts the current retained source as the new baseline.
    sourceBaselineFingerprint: tavrodCatalogFingerprint(current)
  })
  args.store.updateSshTarget(args.target.id, { tavrodFence: { environmentId } })
  await args.claims.flush()
}

function refuse(
  code: string,
  reason: string
): Extract<TavrodDeltaMoveResult, { outcome: 'refused' }> {
  return { outcome: 'refused', code, reason }
}
