// Export copies of relay-hosted SSH state without mutating source rows.
import {
  TAVROD_MIGRATION_SCROLLBACK_CHUNK_BYTES,
  type TavrodMigrationTerminalScrollbackSnapshot
} from '../../../../../shared/tavrod-migration/tavrod-migration-scrollback'
import type {
  TavrodMigrationCatalogPayload,
  TavrodMigrationDormantStatePayload,
  TavrodMigrationManifest,
  TavrodMigrationManifestSource
} from '../../../../../shared/tavrod-migration/tavrod-migration-manifest'
import { assertTavrodMigrationManifestDigest } from '../../../../tavrod/migration/tavrod-migration-manifest-digest'
import type { StoreRuntimeState } from '../../../loading-store/store-runtime-state'
import {
  collectTavrodMigrationUntransferredDependencyCensus,
  type TavrodMigrationSourceDependencyCensus
} from '../sessions/tavrod-source-dependency-census'
import {
  collectTavrodMigrationSourceDormantState,
  type TavrodMigrationSourceDormantInspection
} from '../dormancy/tavrod-source-dormant-state'
import { readTavrodMigrationSourceScrollbackChunk } from '../scrollback/tavrod-source-scrollback-state'
import {
  createTavrodMigrationDeltaView,
  type TavrodMigrationDeltaView
} from './tavrod-source-delta-view'
import { syncTavrodMigrationScrollbackRetention } from '../scrollback/tavrod-source-scrollback-retention'
import { createTavrodMigrationLeaveBehindView } from './tavrod-source-leave-behind-view'
import {
  collectTavrodMigrationSourceDrafts,
  type TavrodMigrationSourceDrafts
} from '../worktrees/tavrod-source-draft-rename'

type TavrodSourceExportRuntime = Pick<
  StoreRuntimeState,
  'state' | 'terminalScrollbackSnapshotStorage' | 'retainedScrollbackRefsByMigrationId'
>

const tavrodSourceExportContext = Symbol('TavrodSourceExportPersistence')

export class TavrodSourceExportPersistence {
  readonly [tavrodSourceExportContext]: TavrodSourceExportRuntime

  constructor(runtime: TavrodSourceExportRuntime) {
    this[tavrodSourceExportContext] = runtime
  }

  collectTavrodMigrationSourceDormantState(
    source: TavrodMigrationManifestSource,
    catalog: TavrodMigrationCatalogPayload,
    destinationEnvironmentId?: string
  ): TavrodMigrationDormantStatePayload {
    const runtime = this[tavrodSourceExportContext]
    return collectTavrodMigrationSourceDormantState(
      runtime.state,
      source,
      catalog,
      runtime.terminalScrollbackSnapshotStorage,
      destinationEnvironmentId
    ).payload
  }

  /** The export plus what it could not carry, for a move that must refuse rather than drop rows. */
  inspectTavrodMigrationSourceDormantState(
    source: TavrodMigrationManifestSource,
    catalog: TavrodMigrationCatalogPayload,
    destinationEnvironmentId?: string,
    daemonHistoryLeaf?: (tabId: string, leafId: string) => boolean
  ): TavrodMigrationSourceDormantInspection {
    const runtime = this[tavrodSourceExportContext]
    return collectTavrodMigrationSourceDormantState(
      runtime.state,
      source,
      catalog,
      runtime.terminalScrollbackSnapshotStorage,
      destinationEnvironmentId,
      daemonHistoryLeaf
    )
  }

  collectTavrodMigrationSourceDrafts(manifest: TavrodMigrationManifest): TavrodMigrationSourceDrafts {
    return collectTavrodMigrationSourceDrafts(this[tavrodSourceExportContext].state, manifest)
  }

  createTavrodMigrationDeltaView(moved: TavrodMigrationManifest): TavrodMigrationDeltaView {
    return createTavrodMigrationDeltaView(this[tavrodSourceExportContext], moved)
  }

  /** Preview "Move anyway" without recording consent. */
  createTavrodMigrationLeaveBehindView(targetId: string): TavrodMigrationDeltaView {
    return createTavrodMigrationLeaveBehindView(this[tavrodSourceExportContext], targetId)
  }

  inspectTavrodMigrationUntransferredDependencies(
    manifest: TavrodMigrationManifest
  ): TavrodMigrationSourceDependencyCensus {
    const runtime = this[tavrodSourceExportContext]
    return collectTavrodMigrationUntransferredDependencyCensus(
      runtime.state,
      manifest,
      runtime.terminalScrollbackSnapshotStorage
    )
  }

  /** Retain unfinished migrations' snapshots even if their tabs close. */
  syncTavrodMigrationScrollbackRetention(pending: readonly TavrodMigrationManifest[]): void {
    syncTavrodMigrationScrollbackRetention(this[tavrodSourceExportContext], pending)
  }

  /** Verify snapshot bytes against the signed manifest so changed buffers cannot be transferred. */
  readTavrodMigrationSourceSnapshotChunk(
    manifest: TavrodMigrationManifest,
    ref: string,
    offset: number
  ): { bytesBase64: string; totalBytes: number; eof: boolean } {
    assertTavrodMigrationManifestDigest(manifest)
    const descriptor: TavrodMigrationTerminalScrollbackSnapshot | undefined =
      manifest.payload.dormantState?.terminalScrollbackSnapshots?.find((entry) => entry.ref === ref)
    if (!descriptor) {
      throw new Error('tavrod_migration_source_snapshot_unknown')
    }
    const runtime = this[tavrodSourceExportContext]
    return readTavrodMigrationSourceScrollbackChunk({
      state: runtime.state,
      descriptor,
      retained: [...runtime.retainedScrollbackRefsByMigrationId.values()].some((refs) =>
        refs.has(ref)
      ),
      offset,
      length: TAVROD_MIGRATION_SCROLLBACK_CHUNK_BYTES,
      storage: runtime.terminalScrollbackSnapshotStorage
    })
  }
}
