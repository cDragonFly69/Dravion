import type {
  TavrodMigrationCatalogAbortResult,
  TavrodMigrationCatalogReference,
  TavrodMigrationCatalogReferenceAbortResult,
  TavrodMigrationCatalogState,
  TavrodMigrationManifest
} from '../../../../shared/tavrod-migration/tavrod-migration-manifest'
import type { TavrodMigrationBlobDescriptor } from '../../../../shared/tavrod-migration/tavrod-migration-blob-transfer'
import type { Store } from '../../../persistence/loading-store/store'

/** A moved history waits while a shell runs in its worktree: that shell would overwrite it. */
type WorktreeHasLiveShells = (worktreeId: string) => boolean

type TavrodMigrationCatalogFlushStore = Partial<Pick<Store, 'flushPendingOrThrowAsync'>>
type TavrodMigrationCatalogStageStore = TavrodMigrationCatalogFlushStore &
  Partial<Pick<Store, 'stageTavrodMigrationCatalog'>>
type TavrodMigrationCatalogCommitStore = TavrodMigrationCatalogFlushStore &
  Partial<Pick<Store, 'commitStagedTavrodMigrationCatalog' | 'installTavrodMigrationReceivedBlobs'>>
type TavrodMigrationCatalogAbortStore = TavrodMigrationCatalogFlushStore &
  Partial<Pick<Store, 'abortStagedTavrodMigrationCatalog'>>
type TavrodMigrationCatalogAbortByReferenceStore = TavrodMigrationCatalogFlushStore &
  Partial<Pick<Store, 'abortStagedTavrodMigrationCatalogByReference'>>

export async function stageTavrodMigrationCatalogDurably(args: {
  store: TavrodMigrationCatalogStageStore
  manifest: TavrodMigrationManifest
  signal?: AbortSignal
}): Promise<TavrodMigrationCatalogState> {
  // SAFETY: Returned or mutable Store slots retain their original native missing-method failure.
  const result = args.store.stageTavrodMigrationCatalog!(args.manifest)
  await flushMigrationState(args.store, args.signal)
  return result
}

export async function commitStagedTavrodMigrationCatalogDurably(args: {
  store: TavrodMigrationCatalogCommitStore
  manifest: TavrodMigrationManifest
  signal?: AbortSignal
  expectedBlobs?: readonly TavrodMigrationBlobDescriptor[]
  onDurableCommit: () => void
  worktreeHasLiveShells?: WorktreeHasLiveShells
}): Promise<TavrodMigrationCatalogState> {
  // SAFETY: Returned or mutable Store slots retain their original native missing-method failure.
  const result = args.store.commitStagedTavrodMigrationCatalog!(
    args.manifest,
    args.expectedBlobs ? { expectedBlobs: args.expectedBlobs } : {}
  )
  await flushMigrationState(args.store, args.signal)
  args.onDurableCommit()
  installReceivedBlobs(args.store, args.manifest, args.worktreeHasLiveShells)
  return result
}

/** After the durable commit, on its retries and state queries; the store load retries too. */
function installReceivedBlobs(
  store: Partial<Pick<Store, 'installTavrodMigrationReceivedBlobs'>>,
  manifest: TavrodMigrationManifest,
  worktreeHasLiveShells: WorktreeHasLiveShells | undefined
): void {
  try {
    store.installTavrodMigrationReceivedBlobs?.(manifest, { worktreeHasLiveShells })
  } catch (error) {
    // The catalog is committed; a failed install keeps its blob for the next retry.
    console.error('[tavrod-migration] installing received blobs failed:', error)
  }
}

export async function abortStagedTavrodMigrationCatalogDurably(args: {
  store: TavrodMigrationCatalogAbortStore
  manifest: TavrodMigrationManifest
  signal?: AbortSignal
}): Promise<TavrodMigrationCatalogAbortResult> {
  // SAFETY: Returned or mutable Store slots retain their original native missing-method failure.
  const result = args.store.abortStagedTavrodMigrationCatalog!(args.manifest)
  // An already-absent retry may follow an in-memory abort whose flush failed.
  if (result.state === 'absent') {
    await flushMigrationState(args.store, args.signal)
    return { ...result, durableAbsent: true }
  }
  return result
}

export async function abortStagedTavrodMigrationCatalogByReferenceDurably(args: {
  store: TavrodMigrationCatalogAbortByReferenceStore
  reference: TavrodMigrationCatalogReference
  signal?: AbortSignal
}): Promise<TavrodMigrationCatalogReferenceAbortResult> {
  // SAFETY: Returned or mutable Store slots retain their original native missing-method failure.
  const result = args.store.abortStagedTavrodMigrationCatalogByReference!(args.reference)
  await flushMigrationState(args.store, args.signal)
  // Either answer is flushed first, so a source that cannot re-send the manifest may act on it.
  return result.state === 'absent'
    ? { ...result, durableAbsent: true }
    : { ...result, durableCommitted: true }
}

export function getTavrodMigrationCatalogState(args: {
  store: Partial<
    Pick<Store, 'getTavrodMigrationCatalogState' | 'installTavrodMigrationReceivedBlobs'>
  >
  manifest: TavrodMigrationManifest
  worktreeHasLiveShells?: WorktreeHasLiveShells
}): TavrodMigrationCatalogState {
  // SAFETY: Returned or mutable Store slots retain their original native missing-method failure.
  const result = args.store.getTavrodMigrationCatalogState!(args.manifest)
  if (result.state === 'committed') {
    installReceivedBlobs(args.store, args.manifest, args.worktreeHasLiveShells)
  }
  return result
}

function flushMigrationState(
  store: TavrodMigrationCatalogFlushStore,
  signal?: AbortSignal
): Promise<void> {
  // SAFETY: Returned or mutable Store slots retain their original native missing-method failure.
  return store.flushPendingOrThrowAsync!({
    signal,
    drainToStableGeneration: false
  })
}
