import { MAX_TAVROD_MIGRATION_STAGED_CATALOGS } from '../../../shared/tavrod-migration/tavrod-migration-staged-catalog-validation'
import { TAVROD_CATALOG_COMMIT_DOMAINS } from './catalog-commit/tavrod-catalog-commit-domains'
import { TAVROD_MIGRATION_MANIFEST_VERSION } from '../../../shared/tavrod-migration/tavrod-migration-manifest-validation'
import type {
  TavrodMigrationCatalogAbortResult,
  TavrodMigrationCatalogReference,
  TavrodMigrationCatalogReferenceAbortResult,
  TavrodMigrationCatalogState,
  TavrodMigrationImportReceipt,
  TavrodMigrationManifest
} from '../../../shared/tavrod-migration/tavrod-migration-manifest'
import type {
  TavrodMigrationSnapshotChunkRequest,
  TavrodMigrationSnapshotChunkResult
} from '../../../shared/tavrod-migration/tavrod-migration-scrollback'
import type {
  TavrodMigrationBlobChunkRequest,
  TavrodMigrationBlobChunkResult,
  TavrodMigrationBlobDescriptor
} from '../../../shared/tavrod-migration/tavrod-migration-blob-transfer'
import type { RepoLifecycleOperations } from '../loading-store/project-catalog/repo-lifecycle-operations'
import type { StoreRuntimeState } from '../loading-store/store-runtime-state'

import { scheduleSave } from '../loading-store/profile-writing/write-scheduling'
import type { WriteSchedulingOperations } from '../loading-store/profile-writing/write-scheduling'
import {
  applyPreparedTavrodMigrationCatalog,
  assertTavrodMigrationReceiptMatchesManifest,
  assertSameTavrodMigrationManifest,
  prepareTavrodMigrationCatalog,
  type PreparedTavrodMigrationCatalog
} from './catalog-commit/tavrod-catalog-records'
import {
  expireTavrodMigrationStages,
  findTavrodMigrationImportReceipt,
  isLiveTavrodMigrationStage,
  recordTavrodMigrationCommitWriteGeneration,
  recordTavrodMigrationImportReceipt,
  type TavrodMigrationCommitGenerationRuntime
} from './catalog-commit/tavrod-catalog-receipt-ledger'
import {
  abortTavrodMigrationSnapshots,
  assertTavrodMigrationSnapshotsReady,
  commitTavrodMigrationSnapshots,
  inspectTavrodMigrationSnapshotUploads,
  pruneTavrodMigrationSnapshotStaging,
  stageTavrodMigrationSnapshotChunk
} from './terminal-history/tavrod-scrollback-snapshot-transfer'
import {
  abortTavrodMigrationBlobs,
  assertTavrodMigrationBlobSetMatches,
  assertTavrodMigrationBlobsReady,
  commitTavrodMigrationBlobs,
  inspectTavrodMigrationBlobUploads,
  pruneTavrodMigrationBlobStaging,
  stageTavrodMigrationBlobChunk
} from './blob-transfer/tavrod-migration-blob-staging'
import { withStagedAutomationRunHistory } from './catalog-commit/tavrod-staged-automation-run-history'
import { assertTavrodMigrationBlobContentsValid } from './blob-transfer/tavrod-migration-blob-installers'
import {
  abortTavrodMigrationCatalogByReference,
  committedMigrations,
  stagedManifests
} from './catalog-commit/tavrod-catalog-reference-abort'

type TavrodCatalogImportRuntime = TavrodMigrationCommitGenerationRuntime &
  Pick<StoreRuntimeState, 'state' | 'terminalScrollbackSnapshotStorage' | 'tavrodMigrationBlobRoot'>

const tavrodCatalogImportContext = Symbol('TavrodCatalogImportPersistence')
type TavrodCatalogImportContext = {
  runtime: TavrodCatalogImportRuntime
  repos: RepoLifecycleOperations
  scheduling: WriteSchedulingOperations
}

// Manifests arrive parsed; the RPC boundary verified the digest over the bytes as sent.

export class TavrodCatalogImportPersistence {
  readonly [tavrodCatalogImportContext]: TavrodCatalogImportContext

  constructor(
    runtime: TavrodCatalogImportRuntime,
    repos: RepoLifecycleOperations,
    scheduling: WriteSchedulingOperations
  ) {
    this[tavrodCatalogImportContext] = { runtime, repos, scheduling }
  }

  stageTavrodMigrationCatalog(
    manifest: TavrodMigrationManifest,
    options: { now?: () => Date } = {}
  ): TavrodMigrationCatalogState {
    const context = this[tavrodCatalogImportContext]
    const now = options.now ?? (() => new Date())
    if (expireTavrodMigrationStages(context.runtime.state, now().getTime())) {
      scheduleSave(context.scheduling, ['tavrodMigrationStagedCatalogs'])
    }
    pruneTavrodMigrationSnapshotStaging(
      stagedManifests(context.runtime.state),
      context.runtime.terminalScrollbackSnapshotStorage
    )
    pruneTavrodMigrationBlobStaging(
      stagedManifests(context.runtime.state),
      committedMigrations(context.runtime.state),
      context.runtime.tavrodMigrationBlobRoot
    )
    const current = migrationCatalogState(context.runtime, manifest)
    if (current.state === 'committed') {
      return current
    }
    prepareTavrodMigrationCatalog(manifest, context.runtime.state)
    if (current.state === 'staged') {
      return current
    }
    const staged = context.runtime.state.tavrodMigrationStagedCatalogs ?? []
    if (staged.length >= MAX_TAVROD_MIGRATION_STAGED_CATALOGS) {
      throw new Error('tavrod_migration_staging_capacity_exceeded')
    }
    const stagedAt = now().toISOString()
    context.runtime.state.tavrodMigrationStagedCatalogs = [
      ...staged,
      {
        version: TAVROD_MIGRATION_MANIFEST_VERSION,
        manifest: structuredClone(manifest),
        stagedAt
      }
    ]
    scheduleSave(context.scheduling, ['tavrodMigrationStagedCatalogs'])
    return stagedCatalogState(manifest, stagedAt, context.runtime)
  }

  stageTavrodMigrationSnapshotChunk(
    request: TavrodMigrationSnapshotChunkRequest
  ): TavrodMigrationSnapshotChunkResult {
    const context = this[tavrodCatalogImportContext]
    return stageTavrodMigrationSnapshotChunk({
      stagedManifest:
        stagedManifests(context.runtime.state).find(
          (manifest) => manifest.migrationId === request.migrationId
        ) ?? null,
      storage: context.runtime.terminalScrollbackSnapshotStorage,
      request
    })
  }

  stageTavrodMigrationBlobChunk(
    request: TavrodMigrationBlobChunkRequest
  ): TavrodMigrationBlobChunkResult {
    const context = this[tavrodCatalogImportContext]
    return stageTavrodMigrationBlobChunk({
      stagedManifest:
        stagedManifests(context.runtime.state).find(
          (manifest) => manifest.migrationId === request.migrationId
        ) ?? null,
      root: context.runtime.tavrodMigrationBlobRoot,
      request
    })
  }

  /** Omitted expectedBlobs preserves older senders' commit behavior. */
  commitStagedTavrodMigrationCatalog(
    manifest: TavrodMigrationManifest,
    options: { now?: () => Date; expectedBlobs?: readonly TavrodMigrationBlobDescriptor[] } = {}
  ): TavrodMigrationCatalogState {
    const context = this[tavrodCatalogImportContext]
    const current = migrationCatalogState(context.runtime, manifest)
    if (current.state === 'committed') {
      return current
    }
    if (current.state !== 'staged') {
      throw new Error('tavrod_migration_catalog_not_staged')
    }
    const blobRoot = context.runtime.tavrodMigrationBlobRoot
    assertTavrodMigrationSnapshotsReady(manifest, context.runtime.terminalScrollbackSnapshotStorage)
    if (options.expectedBlobs) {
      assertTavrodMigrationBlobSetMatches(manifest, blobRoot, options.expectedBlobs)
    }
    assertTavrodMigrationBlobsReady(manifest, blobRoot)
    assertTavrodMigrationBlobContentsValid(manifest, blobRoot)
    const prepared = prepareTavrodMigrationCatalog(
      withStagedAutomationRunHistory(manifest, blobRoot),
      context.runtime.state
    )
    commitTavrodMigrationSnapshots(manifest, context.runtime.terminalScrollbackSnapshotStorage)
    commitTavrodMigrationBlobs(manifest, blobRoot)
    const receipt = commitPreparedCatalog(context, manifest, prepared, options.now)
    const generationBefore = context.runtime.writeGeneration
    scheduleSave(context.scheduling, TAVROD_CATALOG_COMMIT_DOMAINS)
    recordTavrodMigrationCommitWriteGeneration(context.runtime, manifest, generationBefore)
    return committedCatalogState(receipt)
  }

  abortStagedTavrodMigrationCatalog(
    manifest: TavrodMigrationManifest
  ): TavrodMigrationCatalogAbortResult {
    const context = this[tavrodCatalogImportContext]
    const current = migrationCatalogState(context.runtime, manifest)
    if (current.state === 'committed' || current.state === 'absent') {
      return { ...current, aborted: false }
    }
    // Staged rows are dormant and unreferenced outside this stage.
    context.runtime.state.tavrodMigrationStagedCatalogs = (
      context.runtime.state.tavrodMigrationStagedCatalogs ?? []
    ).filter((entry) => entry.manifest.migrationId !== manifest.migrationId)
    abortTavrodMigrationSnapshots(manifest, context.runtime.terminalScrollbackSnapshotStorage)
    abortTavrodMigrationBlobs(manifest, context.runtime.tavrodMigrationBlobRoot)
    scheduleSave(context.scheduling, ['tavrodMigrationStagedCatalogs'])
    return { ...absentCatalogState(manifest), aborted: true }
  }

  /** Use the stored manifest when the source cannot send one. */
  abortStagedTavrodMigrationCatalogByReference(
    reference: TavrodMigrationCatalogReference
  ): TavrodMigrationCatalogReferenceAbortResult {
    return abortTavrodMigrationCatalogByReference(
      this[tavrodCatalogImportContext].runtime.state,
      reference,
      (manifest) => this.abortStagedTavrodMigrationCatalog(manifest)
    )
  }

  getTavrodMigrationCatalogState(manifest: TavrodMigrationManifest): TavrodMigrationCatalogState {
    const context = this[tavrodCatalogImportContext]
    return migrationCatalogState(context.runtime, manifest)
  }

  hasStagedTavrodMigrationCatalog(now: number = Date.now()): boolean {
    return (this[tavrodCatalogImportContext].runtime.state.tavrodMigrationStagedCatalogs ?? []).some(
      (entry) => isLiveTavrodMigrationStage(entry.stagedAt, now)
    )
  }
}

function commitPreparedCatalog(
  context: TavrodCatalogImportContext,
  manifest: TavrodMigrationManifest,
  prepared: PreparedTavrodMigrationCatalog,
  now?: () => Date
): TavrodMigrationImportReceipt {
  applyPreparedTavrodMigrationCatalog(prepared, context.runtime.state, context.repos)
  const receipt: TavrodMigrationImportReceipt = {
    version: TAVROD_MIGRATION_MANIFEST_VERSION,
    migrationId: manifest.migrationId,
    manifestSha256: manifest.manifestSha256,
    source: structuredClone(manifest.source),
    importedAt: (now ?? (() => new Date()))().toISOString(),
    repositoryIds: prepared.repositories.map((repo) => repo.id),
    projectGroupIds: prepared.projectGroups.map((group) => group.id),
    folderWorkspaceIds: prepared.folderWorkspaces.map((workspace) => workspace.id)
  }
  context.runtime.state.tavrodMigrationStagedCatalogs = (
    context.runtime.state.tavrodMigrationStagedCatalogs ?? []
  ).filter((entry) => entry.manifest.migrationId !== manifest.migrationId)
  recordTavrodMigrationImportReceipt(context.runtime.state, receipt)
  return receipt
}

function migrationCatalogState(
  runtime: TavrodCatalogImportRuntime,
  manifest: TavrodMigrationManifest
): TavrodMigrationCatalogState {
  const { state } = runtime
  const receipt = findTavrodMigrationImportReceipt(state, manifest)
  if (receipt) {
    assertCommittedReceipt(receipt, manifest)
    return committedCatalogState(receipt)
  }
  const staged = state.tavrodMigrationStagedCatalogs?.find(
    (entry) => entry.manifest.migrationId === manifest.migrationId
  )
  if (!staged) {
    return absentCatalogState(manifest)
  }
  assertSameTavrodMigrationManifest(staged.manifest, manifest)
  return stagedCatalogState(manifest, staged.stagedAt, runtime)
}

// A committed receipt stays authoritative even after live rows and snapshots change.
function assertCommittedReceipt(
  receipt: TavrodMigrationImportReceipt,
  manifest: TavrodMigrationManifest
): void {
  if (receipt.manifestSha256 !== manifest.manifestSha256) {
    throw new Error('tavrod_migration_id_reused_with_different_manifest')
  }
  assertTavrodMigrationReceiptMatchesManifest(receipt, manifest)
}

function absentCatalogState(manifest: TavrodMigrationManifest): TavrodMigrationCatalogState {
  return {
    state: 'absent',
    migrationId: manifest.migrationId,
    manifestSha256: manifest.manifestSha256
  }
}

function stagedCatalogState(
  manifest: TavrodMigrationManifest,
  stagedAt: string,
  runtime: TavrodCatalogImportRuntime
): TavrodMigrationCatalogState {
  const snapshotUploads = inspectTavrodMigrationSnapshotUploads(
    manifest,
    runtime.terminalScrollbackSnapshotStorage
  )
  // Omit absent uploads to preserve older hosts' response shape.
  const blobUploads = inspectTavrodMigrationBlobUploads(manifest, runtime.tavrodMigrationBlobRoot)
  return {
    state: 'staged',
    migrationId: manifest.migrationId,
    manifestSha256: manifest.manifestSha256,
    stagedAt,
    ...(snapshotUploads ? { snapshotUploads } : {}),
    ...(blobUploads ? { blobUploads } : {})
  }
}

function committedCatalogState(receipt: TavrodMigrationImportReceipt): TavrodMigrationCatalogState {
  return {
    state: 'committed',
    migrationId: receipt.migrationId,
    manifestSha256: receipt.manifestSha256,
    receipt: structuredClone(receipt)
  }
}
