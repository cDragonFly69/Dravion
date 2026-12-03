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
  TavrodMigrationBlobChunkResult,
  TavrodMigrationBlobDescriptor
} from '../../../../shared/tavrod-migration/tavrod-migration-blob-transfer'
import {
  abortStagedTavrodMigrationCatalogByReferenceDurably,
  abortStagedTavrodMigrationCatalogDurably,
  commitStagedTavrodMigrationCatalogDurably,
  getTavrodMigrationCatalogState,
  stageTavrodMigrationCatalogDurably
} from './tavrod-migration-catalog-import'
import { TavroRuntimeWithResolveExitWaiters } from '../../terminal/wait/terminal-wait-settlements'
import type { RuntimeStore } from '../../construction/runtime-store-contract'

type MigrationStoreKey =
  | 'stageTavrodMigrationCatalog'
  | 'commitStagedTavrodMigrationCatalog'
  | 'stageTavrodMigrationSnapshotChunk'
  | 'stageTavrodMigrationBlobChunk'
  | 'abortStagedTavrodMigrationCatalog'
  | 'abortStagedTavrodMigrationCatalogByReference'
  | 'getTavrodMigrationCatalogState'
  | 'flushPendingOrThrowAsync'

export abstract class TavroRuntimeWithMigrationCatalog extends TavroRuntimeWithResolveExitWaiters {
  async stageTavrodMigrationCatalog(
    manifest: TavrodMigrationManifest,
    options: { signal?: AbortSignal } = {}
  ): Promise<TavrodMigrationCatalogState> {
    return stageTavrodMigrationCatalogDurably({
      store: this.requireMigrationStore('stageTavrodMigrationCatalog', 'flushPendingOrThrowAsync'),
      manifest,
      signal: options.signal
    })
  }

  async commitStagedTavrodMigrationCatalog(
    manifest: TavrodMigrationManifest,
    options: {
      signal?: AbortSignal
      expectedBlobs?: readonly TavrodMigrationBlobDescriptor[]
    } = {}
  ): Promise<TavrodMigrationCatalogState> {
    return commitStagedTavrodMigrationCatalogDurably({
      store: this.requireMigrationStore(
        'commitStagedTavrodMigrationCatalog',
        'flushPendingOrThrowAsync'
      ),
      manifest,
      signal: options.signal,
      expectedBlobs: options.expectedBlobs,
      worktreeHasLiveShells: this.migrationWorktreeHasLiveShells,
      onDurableCommit: () => {
        this.invalidateResolvedWorktreeCache()
        this.notifyReposChanged()
      }
    })
  }

  stageTavrodMigrationSnapshotChunk(
    request: TavrodMigrationSnapshotChunkRequest
  ): TavrodMigrationSnapshotChunkResult {
    // SAFETY: The virtual Store may differ from the checked Store; preserve its native failure.
    return this.requireMigrationStore('stageTavrodMigrationSnapshotChunk')
      .stageTavrodMigrationSnapshotChunk!(request)
  }

  stageTavrodMigrationBlobChunk(
    request: TavrodMigrationBlobChunkRequest
  ): TavrodMigrationBlobChunkResult {
    // SAFETY: The virtual Store may differ from the checked Store; preserve its native failure.
    return this.requireMigrationStore('stageTavrodMigrationBlobChunk').stageTavrodMigrationBlobChunk!(
      request
    )
  }

  async abortStagedTavrodMigrationCatalog(
    manifest: TavrodMigrationManifest,
    options: { signal?: AbortSignal } = {}
  ): Promise<TavrodMigrationCatalogAbortResult> {
    return abortStagedTavrodMigrationCatalogDurably({
      store: this.requireMigrationStore(
        'abortStagedTavrodMigrationCatalog',
        'flushPendingOrThrowAsync'
      ),
      manifest,
      signal: options.signal
    })
  }

  async abortStagedTavrodMigrationCatalogByReference(
    reference: TavrodMigrationCatalogReference,
    options: { signal?: AbortSignal } = {}
  ): Promise<TavrodMigrationCatalogReferenceAbortResult> {
    return abortStagedTavrodMigrationCatalogByReferenceDurably({
      store: this.requireMigrationStore(
        'abortStagedTavrodMigrationCatalogByReference',
        'flushPendingOrThrowAsync'
      ),
      reference,
      signal: options.signal
    })
  }

  getTavrodMigrationCatalogState(manifest: TavrodMigrationManifest): TavrodMigrationCatalogState {
    return getTavrodMigrationCatalogState({
      store: this.requireMigrationStore('getTavrodMigrationCatalogState'),
      manifest,
      worktreeHasLiveShells: this.migrationWorktreeHasLiveShells
    })
  }

  /** Install deferred migrated history after host-shell discovery; unanswered inventory retries on the next catalog query. */
  async installPendingTavrodMigrationShellHistory(): Promise<void> {
    const store = this.store
    // Every daemon start calls this; no pending blobs must cost no inventory.
    if (
      !store?.installPendingTavrodMigrationReceivedBlobs ||
      !store.hasPendingTavrodMigrationShellHistory?.()
    ) {
      return
    }
    // Inventory first to find restart-surviving shells; real worktrees preserve their restored orchestration receipts.
    if (
      this.ptyController?.listProcesses &&
      !(await this.refreshPtyWorktreeRecordsWithControllerInventory([
        ...(await this.getResolvedWorktreeMap()).values()
      ]))
    ) {
      console.warn('[tavrod-migration] shell history waits: the terminal inventory did not answer')
      return
    }
    store.installPendingTavrodMigrationReceivedBlobs({
      worktreeHasLiveShells: this.migrationWorktreeHasLiveShells
    })
  }

  override onPtyExit(
    ...args: Parameters<TavroRuntimeWithResolveExitWaiters['onPtyExit']>
  ): ReturnType<TavroRuntimeWithResolveExitWaiters['onPtyExit']> {
    const worktreeId = this.ptysById.get(args[0])?.worktreeId
    const result = super.onPtyExit(...args)
    if (worktreeId) {
      try {
        this.store?.installDeferredTavrodMigrationShellHistory?.(worktreeId, {
          worktreeHasLiveShells: this.migrationWorktreeHasLiveShells
        })
      } catch (error) {
        console.error('[tavrod-migration] installing deferred shell history failed:', error)
      }
    }
    return result
  }

  // Migrated history belongs here; same-id SSH twins never write it.
  private readonly migrationWorktreeHasLiveShells = (worktreeId: string): boolean =>
    this.getLivePtyIdsForWorktree(worktreeId, undefined, { resolvedConnectionId: null }).size > 0

  // Check the captured Store, not a potentially different virtual return.
  private requireMigrationStore(...methods: MigrationStoreKey[]): RuntimeStore {
    const store = this.store
    if (!store || methods.some((method) => typeof store[method] !== 'function')) {
      throw new Error('runtime_unavailable')
    }
    return this.requireStore()
  }
}
