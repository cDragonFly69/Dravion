/** Keep source authority until durable destination commit. Verify the fenced export before stage/commit; resolve lost replies by catalog reads and persist journal transitions before returning. Never release a committed destination. */
import type {
  TavrodMigrationCatalogAbortResult,
  TavrodMigrationCatalogReference,
  TavrodMigrationCatalogReferenceAbortResult,
  TavrodMigrationCatalogState,
  TavrodMigrationManifest
} from '../../../../shared/tavrod-migration/tavrod-migration-manifest'
import type {
  TavrodMigrationSnapshotChunkRequest,
  TavrodMigrationSnapshotChunkResult
} from '../../../../shared/tavrod-migration/tavrod-migration-scrollback'
import type {
  TavrodMigrationBlobChunkRequest,
  TavrodMigrationBlobChunkResult
} from '../../../../shared/tavrod-migration/tavrod-migration-blob-transfer'
import type {
  TavrodMigrationSourceCutover,
  TavrodMigrationSourceCutoverPhase
} from '../../../../shared/tavrod-migration/tavrod-migration-source-cutover'
import { resolveDurableTavrodCatalogMutation } from './tavrod-catalog-durable-mutation'
import { TAVROD_MIGRATION_DESTINATION_UNSUPPORTED } from '../catalog/tavrod-migration-request'
import { tavrodMigrationRequestFits } from '../catalog/tavrod-migration-request-budget'
import {
  listTavrodMigrationSourceCutovers,
  writeTavrodMigrationSourceCutover
} from '../../../persistence/migrating-tavrod-catalog/cutover-journals/tavrod-migration-cutover-journal'
import type { TavrodMigrationSourceCutoverPort } from './tavrod-migration-source'
import {
  transferTavrodMigrationSnapshots,
  type TavrodMigrationSnapshotSource
} from '../transfers/tavrod-migration-snapshot-coordinator'
import {
  exportedTavrodMigrationBlobSource,
  transferTavrodMigrationBlobs
} from '../transfers/tavrod-migration-blob-coordinator'
import type { TavrodMigrationExportedBlob } from '../../../persistence/migrating-tavrod-catalog/source/catalog/tavrod-migration-manifest-export'
import type { TavrodMigrationPreflightStore } from '../../../ssh/targets/ssh-target-tavrod-preflight'
import { sshRelayMigrationCutoverPort } from '../../../ssh/migration-source/tavrod-migration-ssh-relay-source'
import type { SshTargetTavrodClaims } from '../../../ssh/targets/ssh-target-tavrod-claims'

export type TavrodMigrationDestinationCatalog = {
  readState: (manifest: TavrodMigrationManifest) => Promise<TavrodMigrationCatalogState>
  stage: (manifest: TavrodMigrationManifest) => Promise<TavrodMigrationCatalogState>
  commit: (manifest: TavrodMigrationManifest) => Promise<TavrodMigrationCatalogState>
  abort: (manifest: TavrodMigrationManifest) => Promise<TavrodMigrationCatalogAbortResult>
  /** Use identity-only abort when the journal's full manifest cannot fit a request. */
  abortByReference: (
    manifest: TavrodMigrationCatalogReference
  ) => Promise<TavrodMigrationCatalogReferenceAbortResult>
  stageChunk: (
    request: TavrodMigrationSnapshotChunkRequest
  ) => Promise<TavrodMigrationSnapshotChunkResult>
  /** Read fresh before blobs are sent: each blob kind needs its own capability. */
  readCapabilities: () => Promise<readonly string[]>
  stageBlobChunk: (
    request: TavrodMigrationBlobChunkRequest
  ) => Promise<TavrodMigrationBlobChunkResult>
}

export type TavrodMigrationCutoverContext = {
  userDataPath: string
  store: TavrodMigrationPreflightStore & TavrodMigrationSnapshotSource
  claims: SshTargetTavrodClaims
  destination: TavrodMigrationDestinationCatalog
  /** Rebuild copied stores for each check so concurrent edits remain visible. */
  freshSource?: () => TavrodMigrationPreflightStore
  /** The fenced source; defaults to the relay-era SSH target the journal names. */
  source?: TavrodMigrationSourceCutoverPort
  now?: () => Date
}

function cutoverSource(context: TavrodMigrationCutoverContext): TavrodMigrationSourceCutoverPort {
  return context.source ?? sshRelayMigrationCutoverPort(context)
}

export async function stageTavrodMigrationDestination(
  context: TavrodMigrationCutoverContext,
  migrationId: string
): Promise<TavrodMigrationSourceCutover> {
  let cutover = requireCutover(context.userDataPath, migrationId)
  if (cutover.phase === 'destination-committed' || cutover.phase === 'source-retired') {
    return cutover
  }
  const blobs = assertSourceUnchanged(context, cutover)
  const { destination } = context
  const read = await destination.readState(cutover.manifest)
  const state =
    read.state === 'committed'
      ? await confirmDurableCommit(destination, cutover.manifest)
      : await resolveDurableTavrodCatalogMutation(
          () => destination.stage(cutover.manifest),
          () => destination.readState(cutover.manifest),
          (observed) => observed.state !== 'absent'
        )
  cutover = recordObservedState(context, cutover, state)
  if (state.state === 'staged') {
    await transferTavrodMigrationSnapshots({
      source: context.store,
      manifest: cutover.manifest,
      state,
      destination: { readState: destination.readState, stageChunk: destination.stageChunk }
    })
    await transferTavrodMigrationBlobs({
      source: exportedTavrodMigrationBlobSource(blobs),
      manifest: cutover.manifest,
      blobs: blobs.map((blob) => blob.descriptor),
      destination: {
        readCapabilities: destination.readCapabilities,
        readState: destination.readState,
        stageChunk: destination.stageBlobChunk
      }
    })
  }
  return cutover
}

export async function commitTavrodMigrationDestination(
  context: TavrodMigrationCutoverContext,
  migrationId: string
): Promise<TavrodMigrationSourceCutover> {
  const staged = await stageTavrodMigrationDestination(context, migrationId)
  if (staged.phase !== 'destination-staged') {
    return staged
  }
  assertSourceUnchanged(context, staged)
  const { destination } = context
  // A lost commit reply may hide success; catalog read decides the next step.
  const state = await resolveDurableTavrodCatalogMutation(
    () => destination.commit(staged.manifest),
    () => destination.readState(staged.manifest),
    (observed) => observed.state === 'committed'
  )
  if (state.state !== 'committed') {
    throw new Error(`tavrod_migration_commit_not_committed:${state.state}`)
  }
  return recordObservedState(context, staged, state)
}

export type TavrodMigrationAbortResult =
  | { outcome: 'released'; evidence: 'catalog-absent' | 'destination-unsupported' }
  | { outcome: 'refused'; code: string; reason: string }

/** Release only on proven destination absence; default drops journal/fence, while delta moves retain the fence. */
export async function abortTavrodMigrationCutover(
  context: TavrodMigrationCutoverContext,
  migrationId: string,
  release: (cutover: TavrodMigrationSourceCutover) => Promise<void> = (cutover) =>
    cutoverSource(context).releaseFence(cutover)
): Promise<TavrodMigrationAbortResult> {
  const cutover = requireCutover(context.userDataPath, migrationId)
  if (cutover.phase === 'destination-committed' || cutover.phase === 'source-retired') {
    return committedRefusal()
  }
  const { destination } = context
  // Older journals can hold oversized manifests; identity-only abort must still release them.
  if (!tavrodMigrationRequestFits({ manifest: cutover.manifest })) {
    const aborted = await destination.abortByReference(cutover.manifest)
    if (aborted.state === 'committed') {
      return committedRefusal()
    }
    await release(cutover)
    return { outcome: 'released', evidence: 'catalog-absent' }
  }
  let state: TavrodMigrationCatalogState
  try {
    state = await destination.readState(cutover.manifest)
  } catch (error) {
    // Unsupported proves absence only before any stage could have landed.
    if (isDestinationUnsupported(error) && cutover.phase === 'source-fenced') {
      await release(cutover)
      return { outcome: 'released', evidence: 'destination-unsupported' }
    }
    throw error
  }
  if (state.state !== 'committed') {
    state = await abortWithRecovery(destination, cutover.manifest)
  }
  if (state.state === 'committed') {
    recordObservedState(context, cutover, await confirmDurableCommit(destination, cutover.manifest))
    return committedRefusal()
  }
  if (state.state !== 'absent') {
    throw new Error(`tavrod_migration_abort_not_absent:${state.state}`)
  }
  await release(cutover)
  return { outcome: 'released', evidence: 'catalog-absent' }
}

/** Committed reads may be unflushed memory; require the idempotent commit acknowledgement to prove durability. */
export async function confirmDurableCommit(
  destination: TavrodMigrationDestinationCatalog,
  manifest: TavrodMigrationManifest
): Promise<TavrodMigrationCatalogState> {
  const state = await destination.commit(manifest)
  if (state.state !== 'committed') {
    throw new Error(`tavrod_migration_commit_not_committed:${state.state}`)
  }
  return state
}

function assertSourceUnchanged(
  context: TavrodMigrationCutoverContext,
  cutover: TavrodMigrationSourceCutover
): TavrodMigrationExportedBlob[] {
  return cutoverSource(context).verifyFence(cutover)
}

/** Persist observed state before returning. */
function recordObservedState(
  context: TavrodMigrationCutoverContext,
  cutover: TavrodMigrationSourceCutover,
  state: TavrodMigrationCatalogState
): TavrodMigrationSourceCutover {
  if (state.state === 'absent') {
    throw new Error('tavrod_migration_destination_catalog_absent')
  }
  if (
    state.migrationId !== cutover.migrationId ||
    state.manifestSha256 !== cutover.manifestSha256
  ) {
    throw new Error('tavrod_migration_destination_state_mismatch')
  }
  if (
    state.state === 'committed' &&
    (state.receipt.migrationId !== cutover.migrationId ||
      state.receipt.manifestSha256 !== cutover.manifestSha256)
  ) {
    throw new Error('tavrod_migration_destination_receipt_mismatch')
  }
  const phase: TavrodMigrationSourceCutoverPhase =
    state.state === 'committed' ? 'destination-committed' : 'destination-staged'
  if (phase === cutover.phase) {
    return cutover
  }
  if (cutover.phase === 'destination-committed' || cutover.phase === 'source-retired') {
    // Never regress a proven commit.
    return cutover
  }
  const next: TavrodMigrationSourceCutover = {
    ...cutover,
    phase,
    updatedAt: (context.now ?? (() => new Date()))().toISOString()
  }
  writeTavrodMigrationSourceCutover(context.userDataPath, next)
  return next
}

/** Aborts staging; a failed abort is decided by a re-read, never assumed. */
export async function abortWithRecovery(
  destination: TavrodMigrationDestinationCatalog,
  manifest: TavrodMigrationManifest
): Promise<TavrodMigrationCatalogState> {
  try {
    return await destination.abort(manifest)
  } catch (abortError) {
    try {
      const observed = await destination.readState(manifest)
      if (observed.state === 'committed') {
        return observed
      }
      if (observed.state === 'absent') {
        // Absent reads may predate flush; repeat abort to prove durable absence.
        return await destination.abort(manifest)
      }
    } catch {
      // Keep the original failure and fence while abort remains unverifiable.
    }
    throw abortError
  }
}

function requireCutover(userDataPath: string, migrationId: string): TavrodMigrationSourceCutover {
  const cutover = listTavrodMigrationSourceCutovers(userDataPath).find(
    (entry) => entry.migrationId === migrationId
  )
  if (!cutover) {
    throw new Error('tavrod_migration_source_cutover_not_found')
  }
  return cutover
}

function committedRefusal(): TavrodMigrationAbortResult {
  return {
    outcome: 'refused',
    code: 'tavrod_migration_committed_source_cannot_be_released',
    reason: 'This host’s Tavro server already holds this migration; it can only move forward.'
  }
}

function isDestinationUnsupported(error: unknown): boolean {
  return error instanceof Error && error.message === TAVROD_MIGRATION_DESTINATION_UNSUPPORTED
}
