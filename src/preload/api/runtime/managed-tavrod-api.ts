/** Managed tavrod servers over SSH; desktop-only, so web clients leave it undefined. */
import { ipcRenderer } from 'electron'
import type {
  TavrodDeltaMovePreview,
  TavrodDeltaMoveResult,
  TavrodManagedCancelStopResult,
  TavrodManagedConversionResult,
  TavrodManagedDeployResult,
  TavrodManagedForgetResult,
  TavrodManagedPastLiveTerminals,
  TavrodManagedPendingMigrationRow,
  TavrodManagedRecoveryResult,
  TavrodManagedRestartResult,
  TavrodManagedStaleLockReclaimRequest,
  TavrodManagedStaleLockReclaimResult,
  TavrodManagedRollbackResult,
  TavrodManagedRuntimeStatus,
  TavrodManagedStopResult
} from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import type { PublicKnownRuntimeEnvironment } from '../../../shared/remote-runtime/host-catalog/runtime-environments'
import type {
  RuntimeSshAccessLinkRequest,
  RuntimeSshAccessUnlinkRequest
} from '../../../shared/remote-runtime/host-catalog/runtime-ssh-access'

export type ManagedTavrodPreloadApi = {
  deploy: (args: {
    name: string
    sshTargetId: string
    force?: boolean
  }) => Promise<TavrodManagedDeployResult>
  getStatus: (args: { selector: string }) => Promise<TavrodManagedRuntimeStatus>
  update: (args: {
    selector: string
    force?: boolean
    pastLiveTerminals?: TavrodManagedPastLiveTerminals
  }) => Promise<TavrodManagedDeployResult>
  rollback: (args: { selector: string }) => Promise<TavrodManagedRollbackResult>
  recover: (args: {
    selector: string
    /** Restore the snapshot over state a rejected build changed; see TAVROD_RECOVERY_CHANGED_STATE_CODE. */
    acceptChangedState?: boolean
  }) => Promise<TavrodManagedRecoveryResult>
  /** Restarts from this client's SSH session; refused while terminals run. */
  restart: (args: { selector: string }) => Promise<TavrodManagedRestartResult>
  /** Without `yes`, only reports whether the host's instance lock may be cleared. */
  reclaimStaleLock: (
    args: { selector: string } & TavrodManagedStaleLockReclaimRequest
  ) => Promise<TavrodManagedStaleLockReclaimResult>
  stop: (args: { selector: string }) => Promise<TavrodManagedStopResult>
  cancelStop: (args: { selector: string }) => Promise<TavrodManagedCancelStopResult>
  forget: (args: { selector: string }) => Promise<TavrodManagedForgetResult>
  linkSshAccess: (args: RuntimeSshAccessLinkRequest) => Promise<PublicKnownRuntimeEnvironment>
  unlinkSshAccess: (args: RuntimeSshAccessUnlinkRequest) => Promise<PublicKnownRuntimeEnvironment>
  convertSshHost: (args: {
    sshTargetId: string
    name: string
  }) => Promise<TavrodManagedConversionResult>
  listPendingMigrations: () => Promise<TavrodManagedPendingMigrationRow[]>
  previewDeltaMove: (args: { sshTargetId: string }) => Promise<TavrodDeltaMovePreview>
  moveDelta: (args: { sshTargetId: string }) => Promise<TavrodDeltaMoveResult>
  keepServerVersion: (args: { sshTargetId: string }) => Promise<void>
  /** "Move anyway": the next connect leaves what can't move on this desktop. */
  allowMoveLeavingBehind: (args: { sshTargetId: string }) => Promise<void>
}

export const managedTavrodApi: ManagedTavrodPreloadApi = {
  deploy: (args) => ipcRenderer.invoke('runtimeEnvironments:deployTavrod', args),
  getStatus: (args) => ipcRenderer.invoke('runtimeEnvironments:getTavrodStatus', args),
  update: (args) => ipcRenderer.invoke('runtimeEnvironments:updateTavrod', args),
  rollback: (args) => ipcRenderer.invoke('runtimeEnvironments:rollbackTavrod', args),
  recover: (args) => ipcRenderer.invoke('runtimeEnvironments:recoverTavrod', args),
  restart: (args) => ipcRenderer.invoke('runtimeEnvironments:restartTavrod', args),
  reclaimStaleLock: (args) => ipcRenderer.invoke('runtimeEnvironments:reclaimTavrodStaleLock', args),
  stop: (args) => ipcRenderer.invoke('runtimeEnvironments:stopTavrod', args),
  cancelStop: (args) => ipcRenderer.invoke('runtimeEnvironments:cancelTavrodStop', args),
  forget: (args) => ipcRenderer.invoke('runtimeEnvironments:forgetTavrod', args),
  linkSshAccess: (args) => ipcRenderer.invoke('runtimeEnvironments:linkSshAccess', args),
  unlinkSshAccess: (args) => ipcRenderer.invoke('runtimeEnvironments:unlinkSshAccess', args),
  convertSshHost: (args) =>
    ipcRenderer.invoke('runtimeEnvironments:convertSshHostToManagedTavrod', args),
  listPendingMigrations: () => ipcRenderer.invoke('runtimeEnvironments:listPendingTavrodMigrations'),
  previewDeltaMove: (args) => ipcRenderer.invoke('runtimeEnvironments:previewTavrodDeltaMove', args),
  moveDelta: (args) => ipcRenderer.invoke('runtimeEnvironments:moveTavrodDelta', args),
  keepServerVersion: (args) =>
    ipcRenderer.invoke('runtimeEnvironments:keepTavrodServerVersion', args),
  allowMoveLeavingBehind: (args) =>
    ipcRenderer.invoke('runtimeEnvironments:allowTavrodMoveLeavingBehind', args)
}
