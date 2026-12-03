import { ipcRenderer } from 'electron'
import type { PreloadApi } from '../../api-types'
import {
  TAVRO_PROFILE_AUTH_STATUS_CHANGED_CHANNEL,
  TAVRO_PROFILE_SIGN_IN_PROGRESS_CHANGED_CHANNEL,
  type TavroCloudSignInProgress,
  type TavroProfileListResult,
  type SwitchTavroProfileResult,
  type TransferTavroProfileProjectResult
} from '../../../shared/tavro-profiles/tavro-profiles'
import { prepareAndInvokeAppRestart } from '../../renderer/restart/renderer-restart-wiring'
import { awaitBeforeUnloadCheckpoint } from '../../renderer/renderer-runtime'

export const tavroProfilesApi = {
  list: () => ipcRenderer.invoke('tavroProfiles:list'),
  authStatus: () => ipcRenderer.invoke('tavroProfiles:authStatus'),
  onAuthStatusChanged: (callback: () => void): (() => void) => {
    const listener = (): void => callback()
    ipcRenderer.on(TAVRO_PROFILE_AUTH_STATUS_CHANGED_CHANNEL, listener)
    return () => ipcRenderer.removeListener(TAVRO_PROFILE_AUTH_STATUS_CHANGED_CHANNEL, listener)
  },
  onSignInProgressChanged: (
    callback: (progress: TavroCloudSignInProgress | null) => void
  ): (() => void) => {
    const listener = (_event: unknown, progress: TavroCloudSignInProgress | null): void =>
      callback(progress)
    ipcRenderer.on(TAVRO_PROFILE_SIGN_IN_PROGRESS_CHANGED_CHANNEL, listener)
    return () => ipcRenderer.removeListener(TAVRO_PROFILE_SIGN_IN_PROGRESS_CHANGED_CHANNEL, listener)
  },
  createLocal: (args) => ipcRenderer.invoke('tavroProfiles:createLocal', args),
  createCloudLinked: (args) => ipcRenderer.invoke('tavroProfiles:createCloudLinked', args),
  switchProfile: (args) =>
    prepareAndInvokeAppRestart(
      window,
      (): Promise<SwitchTavroProfileResult> => ipcRenderer.invoke('tavroProfiles:switch', args),
      awaitBeforeUnloadCheckpoint,
      (result) => result.status === 'relaunching'
    ),
  transferProject: async (args) => {
    const invoke = (): Promise<TransferTavroProfileProjectResult> =>
      ipcRenderer.invoke('tavroProfiles:transferProject', args)
    if (args.mode !== 'move') {
      return invoke()
    }
    const current: TavroProfileListResult = await ipcRenderer.invoke('tavroProfiles:list')
    if (args.sourceProfileId !== current.activeProfileId) {
      return invoke()
    }
    return prepareAndInvokeAppRestart(
      window,
      invoke,
      awaitBeforeUnloadCheckpoint,
      (result) => result.status === 'transferred' && result.willRelaunch === true
    )
  },
  findProjectProfiles: (args) => ipcRenderer.invoke('tavroProfiles:findProjectProfiles', args),
  connectCurrent: () => ipcRenderer.invoke('tavroProfiles:connectCurrent'),
  signInProgress: () => ipcRenderer.invoke('tavroProfiles:signInProgress'),
  cancelSignIn: () => ipcRenderer.invoke('tavroProfiles:cancelSignIn'),
  refreshAuth: () => ipcRenderer.invoke('tavroProfiles:refreshAuth'),
  signOutCurrent: () => ipcRenderer.invoke('tavroProfiles:signOutCurrent'),
  selectOrg: (args) => ipcRenderer.invoke('tavroProfiles:selectOrg', args),
  orgMembersList: (args) => ipcRenderer.invoke('tavroProfiles:orgMembersList', args),
  orgMemberInvite: (args) => ipcRenderer.invoke('tavroProfiles:orgMemberInvite', args),
  orgInviteRevoke: (args) => ipcRenderer.invoke('tavroProfiles:orgInviteRevoke', args),
  orgMemberChangeRole: (args) => ipcRenderer.invoke('tavroProfiles:orgMemberChangeRole', args),
  orgMemberRemove: (args) => ipcRenderer.invoke('tavroProfiles:orgMemberRemove', args),
  openCloudConsole: (args) => ipcRenderer.invoke('tavroProfiles:openCloudConsole', args)
} satisfies PreloadApi['tavroProfiles']
