import { TAVROD_MIGRATION_BLOB_KIND_CONTRACTS } from '../../../../shared/tavrod-migration/tavrod-migration-blob-transfer'
import type { TavrodMigrationManifest } from '../../../../shared/tavrod-migration/tavrod-migration-manifest'
import type { PersistedState } from '../../../../shared/tavro-profiles/persisted-state-types'
import { parsePaneKey } from '../../../../shared/workspace-layout/stable-pane-id'
import { getDaemonHistoryDir } from '../../../daemon/launch/daemon-launch-paths'
import { getHistoryRoot } from '../../../pty/history/terminal-history-paths'
import type { StoreRuntimeState } from '../../loading-store/store-runtime-state'
import {
  findTavrodMigrationImportReceipt,
  isTavrodMigrationCommitDurable
} from '../catalog-commit/tavrod-catalog-receipt-ledger'
import { installTavrodMigrationReceivedBlobs } from './tavrod-migration-blob-installers'
import { listTavrodMigrationReceivedBlobNames } from './tavrod-migration-blob-staging'
import type { TavrodMigrationRequestIdentity } from './tavrod-migration-staged-file'

type TavrodMigrationBlobInstallRuntime = Pick<
  StoreRuntimeState,
  | 'state'
  | 'tavrodMigrationBlobRoot'
  | 'tavrodTerminalRestoreHints'
  | 'paneShellPath'
  | 'deferredShellHistoryWorktreeIds'
  | 'writeGeneration'
  | 'lastDurableWriteGeneration'
  | 'tavrodMigrationCommitWriteGenerations'
>

type ClockOptions = { now?: () => Date }
type InstallOptions = ClockOptions & {
  /** Defer history installation while shells run in its worktree. */
  worktreeHasLiveShells?: (worktreeId: string) => boolean
}

const tavrodMigrationBlobInstallContext = Symbol('TavrodMigrationBlobInstallPersistence')
type TavrodMigrationBlobInstallContext = {
  runtime: TavrodMigrationBlobInstallRuntime
}

export class TavrodMigrationBlobInstallPersistence {
  readonly [tavrodMigrationBlobInstallContext]: TavrodMigrationBlobInstallContext

  constructor(runtime: TavrodMigrationBlobInstallRuntime) {
    this[tavrodMigrationBlobInstallContext] = { runtime }
  }

  /** Wait for durable commit or a restart could lose both the catalog and its consumed blobs. */
  installTavrodMigrationReceivedBlobs(
    manifest: TavrodMigrationManifest,
    options: InstallOptions = {}
  ): void {
    const receipt = findTavrodMigrationImportReceipt(
      this[tavrodMigrationBlobInstallContext].runtime.state,
      manifest
    )
    if (receipt?.manifestSha256 !== manifest.manifestSha256) {
      return
    }
    installCommitted(this[tavrodMigrationBlobInstallContext].runtime, manifest, options)
  }

  /** Recover interrupted installs; disk-loaded receipts already prove durability. */
  installPendingTavrodMigrationReceivedBlobs(options: InstallOptions = {}): void {
    const { runtime } = this[tavrodMigrationBlobInstallContext]
    for (const receipt of [
      ...(runtime.state.tavrodMigrationImportReceipts ?? []),
      ...(runtime.state.tavrodMigrationEvictedReceipts ?? [])
    ]) {
      try {
        installCommitted(runtime, receipt, options)
      } catch (error) {
        console.error(
          `[tavrod-migration] installing received blobs for ${receipt.migrationId} failed:`,
          error
        )
      }
    }
  }

  /** Only the runtime installs pending shell history. */
  hasPendingTavrodMigrationShellHistory(): boolean {
    const { runtime } = this[tavrodMigrationBlobInstallContext]
    return [
      ...(runtime.state.tavrodMigrationImportReceipts ?? []),
      ...(runtime.state.tavrodMigrationEvictedReceipts ?? [])
    ].some((receipt) =>
      listTavrodMigrationReceivedBlobNames(
        runtime.tavrodMigrationBlobRoot,
        receipt,
        'shell-history'
      ).some((key) => TAVROD_MIGRATION_BLOB_KIND_CONTRACTS['shell-history'].key.test(key))
    )
  }

  installDeferredTavrodMigrationShellHistory(
    worktreeId: string,
    options: InstallOptions = {}
  ): void {
    const { runtime } = this[tavrodMigrationBlobInstallContext]
    if (runtime.deferredShellHistoryWorktreeIds.has(worktreeId)) {
      this.installPendingTavrodMigrationReceivedBlobs(options)
    }
  }

  /** Read without consuming. */
  peekTavrodMigrationTerminalRestoreHint(
    paneKey: string,
    worktreeId: string,
    options: ClockOptions = {}
  ): string | null {
    return this[tavrodMigrationBlobInstallContext].runtime.tavrodTerminalRestoreHints.peek(
      paneKey,
      worktreeId,
      clock(options)
    )
  }

  /** Consume after spawn, even if it used a different cwd. */
  consumeTavrodMigrationTerminalRestoreHint(paneKey: string, options: ClockOptions = {}): void {
    this[tavrodMigrationBlobInstallContext].runtime.tavrodTerminalRestoreHints.consume(
      paneKey,
      clock(options)
    )
  }
}

function installCommitted(
  runtime: TavrodMigrationBlobInstallRuntime,
  migration: TavrodMigrationRequestIdentity,
  options: InstallOptions
): void {
  if (!isTavrodMigrationCommitDurable(runtime, migration)) {
    return
  }
  installTavrodMigrationReceivedBlobs({
    migration,
    root: runtime.tavrodMigrationBlobRoot,
    terminalRestoreHints: runtime.tavrodTerminalRestoreHints,
    shellHistoryRoot: getHistoryRoot(),
    terminalHistoryRoot: getDaemonHistoryDir(),
    paneShellPath: () => runtime.paneShellPath(runtime.state.settings?.terminalDefaultShell),
    worktreeHasLiveShells: options.worktreeHasLiveShells,
    deferredShellHistoryWorktreeIds: runtime.deferredShellHistoryWorktreeIds,
    paneWorktreeId: (paneKey) => findPaneWorktreeId(runtime.state, paneKey),
    workspacePath: (worktreeId) => findWorkspacePath(runtime.state, worktreeId),
    now: clock(options)
  })
}

function clock(options: ClockOptions): number {
  return (options.now ?? (() => new Date()))().getTime()
}

// A git worktree id carries its path; a folder workspace's is on its record.
function findWorkspacePath(state: PersistedState, worktreeId: string): string | null {
  const separator = worktreeId.indexOf('::')
  if (separator > 0) {
    return worktreeId.slice(separator + 2) || null
  }
  return state.folderWorkspaces.find((folder) => folder.id === worktreeId)?.folderPath ?? null
}

// The commit merged the moved session in with its worktree ids unchanged.
function findPaneWorktreeId(state: PersistedState, paneKey: string): string | null {
  const tabId = parsePaneKey(paneKey)?.tabId
  if (!tabId) {
    return null
  }
  const sessions = [state.workspaceSession, ...Object.values(state.workspaceSessionsByHostId ?? {})]
  for (const session of sessions) {
    for (const [worktreeId, tabs] of Object.entries(session?.tabsByWorktree ?? {})) {
      if (tabs.some((tab) => tab.id === tabId)) {
        return worktreeId
      }
    }
  }
  return null
}
