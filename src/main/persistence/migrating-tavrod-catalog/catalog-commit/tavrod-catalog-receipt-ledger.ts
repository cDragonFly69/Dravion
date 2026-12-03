// Commit receipts remain authoritative indefinitely; abandoned stages expire.
import { MAX_TAVROD_MIGRATION_IMPORT_RECEIPTS } from '../../../../shared/tavrod-migration/tavrod-migration-manifest-validation'
import type {
  TavrodMigrationImportReceipt,
  TavrodMigrationManifest
} from '../../../../shared/tavrod-migration/tavrod-migration-manifest'
import { MAX_TAVROD_MIGRATION_EVICTED_RECEIPTS } from '../../../../shared/tavrod-migration/tavrod-migration-evicted-receipts'
import type { PersistedState } from '../../../../shared/tavro-profiles/persisted-state-types'
import type { StoreRuntimeState } from '../../loading-store/store-runtime-state'
import {
  tavrodMigrationStagingKey,
  type TavrodMigrationRequestIdentity
} from '../blob-transfer/tavrod-migration-staged-file'

// Allow a week for clients that went offline mid-move.
export const TAVROD_MIGRATION_STAGE_TTL_MS = 7 * 24 * 60 * 60 * 1000

export function findTavrodMigrationImportReceipt(
  state: PersistedState,
  manifest: TavrodMigrationManifest
): TavrodMigrationImportReceipt | undefined {
  const receipt = state.tavrodMigrationImportReceipts?.find(
    (entry) => entry.migrationId === manifest.migrationId
  )
  if (receipt) {
    return receipt
  }
  const evicted = state.tavrodMigrationEvictedReceipts?.find(
    (entry) => entry.migrationId === manifest.migrationId
  )
  // Rebuild the remaining receipt fields from the manifest.
  return evicted
    ? {
        version: manifest.version,
        migrationId: evicted.migrationId,
        manifestSha256: evicted.manifestSha256,
        source: structuredClone(manifest.source),
        importedAt: evicted.importedAt,
        repositoryIds: manifest.payload.repositories.map((repo) => repo.id),
        projectGroupIds: manifest.payload.projectGroups.map((group) => group.id),
        folderWorkspaceIds: manifest.payload.folderWorkspaces.map((workspace) => workspace.id)
      }
    : undefined
}

/** Compact evicted receipts without losing proof of commit. */
export function recordTavrodMigrationImportReceipt(
  state: PersistedState,
  receipt: TavrodMigrationImportReceipt
): void {
  const receipts = [...(state.tavrodMigrationImportReceipts ?? []), receipt]
  const overflow = receipts.length - MAX_TAVROD_MIGRATION_IMPORT_RECEIPTS
  if (overflow > 0) {
    state.tavrodMigrationEvictedReceipts = [
      ...(state.tavrodMigrationEvictedReceipts ?? []),
      ...receipts.slice(0, overflow).map(({ migrationId, manifestSha256, importedAt }) => ({
        migrationId,
        manifestSha256,
        importedAt
      }))
    ].slice(-MAX_TAVROD_MIGRATION_EVICTED_RECEIPTS)
  }
  state.tavrodMigrationImportReceipts = receipts.slice(-MAX_TAVROD_MIGRATION_IMPORT_RECEIPTS)
}

export function isLiveTavrodMigrationStage(stagedAt: string, now: number): boolean {
  return now - Date.parse(stagedAt) < TAVROD_MIGRATION_STAGE_TTL_MS
}

export function expireTavrodMigrationStages(state: PersistedState, now: number): boolean {
  const staged = state.tavrodMigrationStagedCatalogs ?? []
  const live = staged.filter((entry) => isLiveTavrodMigrationStage(entry.stagedAt, now))
  if (live.length === staged.length) {
    return false
  }
  state.tavrodMigrationStagedCatalogs = live
  return true
}

export type TavrodMigrationCommitGenerationRuntime = Pick<
  StoreRuntimeState,
  'writeGeneration' | 'lastDurableWriteGeneration' | 'tavrodMigrationCommitWriteGenerations'
>

/** Call right after the commit's `scheduleSave`; `generationBefore` is read just before it. */
export function recordTavrodMigrationCommitWriteGeneration(
  runtime: TavrodMigrationCommitGenerationRuntime,
  migration: TavrodMigrationRequestIdentity,
  generationBefore: number
): void {
  // Suppressed saves never advance generation; only a disk-loaded receipt can prove durability.
  runtime.tavrodMigrationCommitWriteGenerations.set(
    tavrodMigrationStagingKey(migration),
    runtime.writeGeneration > generationBefore ? runtime.writeGeneration : Number.POSITIVE_INFINITY
  )
}

/** Require disk durability before consuming blobs a restart might need to retry. */
export function isTavrodMigrationCommitDurable(
  runtime: TavrodMigrationCommitGenerationRuntime,
  migration: TavrodMigrationRequestIdentity
): boolean {
  const key = tavrodMigrationStagingKey(migration)
  const required = runtime.tavrodMigrationCommitWriteGenerations.get(key)
  if (required === undefined) {
    return true
  }
  if (runtime.lastDurableWriteGeneration < required) {
    return false
  }
  runtime.tavrodMigrationCommitWriteGenerations.delete(key)
  return true
}
