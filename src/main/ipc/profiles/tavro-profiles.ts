import { ipcMain, type WebContents } from 'electron'
import type { Store } from '../../persistence/loading-store/store'
import { relaunchApp, type AppRelaunchReason } from '../../startup/quit/app-relaunch'
import { quitProcess } from '../../startup/quit/process-quit-request'
import type {
  CreateLocalTavroProfileArgs,
  CreateLocalTavroProfileResult,
  CreateCloudLinkedTavroProfileArgs,
  CreateCloudLinkedTavroProfileResult,
  FindTavroProfileProjectsByPathArgs,
  FindTavroProfileProjectsByPathResult,
  TavroProfileListResult,
  RefreshCurrentTavroProfileAuthResult,
  SwitchTavroProfileArgs,
  SwitchTavroProfileResult,
  TransferTavroProfileProjectArgs,
  TransferTavroProfileProjectResult,
  ConnectCurrentTavroProfileResult,
  TavroProfileAuthStatus,
  TavroCloudSignInProgress,
  SelectTavroProfileOrgArgs,
  SelectTavroProfileOrgResult,
  SignOutCurrentTavroProfileResult
} from '../../../shared/tavro-profiles/tavro-profiles'
import {
  createLocalTavroProfile,
  getTavroProfileListState,
  setActiveTavroProfile
} from '../../tavro-profiles/profile-index-store'
import { initializeNewTavroProfileState } from '../../tavro-profiles/storage/new-profile-state'
import { getProfileUserDataPath } from '../../tavro-profiles/profile-storage-paths'
import { isMultiProfileUiEnabled } from '../../tavro-profiles/profile-ui-scope'
import { transferTavroProfileProject } from '../../tavro-profiles/project-transfer/profile-project-transfer'
import { transferActiveProfileProject } from '../../tavro-profiles/project-transfer/profile-active-transfer'
import { findTavroProfileProjectsByPath } from '../../tavro-profiles/catalog/profile-project-presence'
import {
  flushActiveProfileBeforeFileMutation,
  flushActiveProfileBeforeRelaunch
} from '../../tavro-profiles/storage/profile-persistence-deadline'
import { normalizeExecutionHostId } from '../../../shared/execution-host/execution-host'
import type { TavroAccountService } from '../../tavro-profiles/tavro-account-service'
import { registerTavroProfileOrgMemberHandlers } from './tavro-profile-org-members-handlers'
import {
  isTavroCloudConsoleSection,
  type TavroCloudConsoleOpenResult
} from '../../../shared/tavro-cloud-console'
import { onTavroCloudSessionInvalidated } from '../../tavro-profiles/cloud-session/profile-cloud-session-invalidation'
import {
  broadcastTavroProfileAuthStatusChanged,
  broadcastTavroProfileSignInProgressChanged,
  broadcastTeamPolicyChanges
} from './tavro-profile-auth-status-broadcast'
import {
  cancelTavroCloudSignIn,
  getTavroCloudSignInProgress,
  onTavroCloudSignInProgressChanged
} from '../../tavro-profiles/cloud-auth/profile-cloud-sign-in-progress'
import { profileIdFromArgs } from './tavro-profile-id-arg'
import { transferProjectArgsFromUnknown } from './tavro-profile-project-transfer-args'

type RegisterTavroProfileHandlersOptions = {
  onBeforeRelaunch?: () => void | Promise<void>
}

function findProjectsByPathArgsFromUnknown(args: unknown): FindTavroProfileProjectsByPathArgs {
  if (!args || typeof args !== 'object') {
    throw new Error('invalid_tavro_profile_project_path')
  }
  const candidate = args as FindTavroProfileProjectsByPathArgs
  const path = typeof candidate.path === 'string' ? candidate.path.trim() : ''
  if (!path) {
    throw new Error('invalid_tavro_profile_project_path')
  }
  let executionHostId: FindTavroProfileProjectsByPathArgs['executionHostId'] = null
  if (candidate.executionHostId !== null && candidate.executionHostId !== undefined) {
    if (typeof candidate.executionHostId !== 'string') {
      throw new Error('invalid_tavro_profile_project_path')
    }
    executionHostId = normalizeExecutionHostId(candidate.executionHostId)
    if (!executionHostId) {
      throw new Error('invalid_tavro_profile_project_path')
    }
  }
  return {
    path,
    connectionId:
      typeof candidate.connectionId === 'string' ? candidate.connectionId.trim() || null : null,
    executionHostId,
    excludeProfileId:
      typeof candidate.excludeProfileId === 'string'
        ? candidate.excludeProfileId.trim() || null
        : null
  }
}

function orgIdFromUnknown(args: unknown): string {
  if (!args || typeof args !== 'object') {
    throw new Error('invalid_tavro_profile_org_selection')
  }
  const orgId = (args as SelectTavroProfileOrgArgs).orgId?.trim()
  if (!orgId) {
    throw new Error('invalid_tavro_profile_org_selection')
  }
  return orgId
}

function createCloudLinkedProfileArgsFromUnknown(args: unknown): CreateCloudLinkedTavroProfileArgs {
  if (!args || typeof args !== 'object') {
    return {}
  }
  const candidate = args as CreateCloudLinkedTavroProfileArgs
  const orgId = typeof candidate.orgId === 'string' ? candidate.orgId.trim() : undefined
  const name = typeof candidate.name === 'string' ? candidate.name.trim() : undefined
  return {
    ...(orgId ? { orgId } : {}),
    ...(name ? { name } : {})
  }
}

async function runBeforeProfileRelaunch(
  onBeforeRelaunch?: () => void | Promise<void>
): Promise<void> {
  try {
    await onBeforeRelaunch?.()
  } catch (error) {
    console.warn(
      '[tavro-profiles] Pre-relaunch cleanup failed; continuing profile switch:',
      error instanceof Error ? error.name : typeof error
    )
  }
}

type ProfileRelaunchReason = Extract<AppRelaunchReason, `profile-${string}`>

function scheduleProfileRelaunch(reason: ProfileRelaunchReason, sender: WebContents): void {
  if (!sender.isDestroyed()) {
    sender.send('app:restart-committed')
  }
  setTimeout(() => {
    relaunchApp(reason)
    // Normal quit preserves renderer scrollback, PTY teardown, stats flush and final daemon checkpoints.
    quitProcess()
  }, 150)
}

export function registerTavroProfileHandlers(
  store: Store,
  tavroAccount: TavroAccountService,
  options: RegisterTavroProfileHandlersOptions = {}
): void {
  ipcMain.handle('tavroProfiles:list', (): TavroProfileListResult => ({
    ...getTavroProfileListState(),
    multiProfileUi: isMultiProfileUiEnabled()
  }))

  ipcMain.handle('tavroProfiles:authStatus', (): TavroProfileAuthStatus =>
    tavroAccount.getAuthStatus()
  )

  // Push background invalidation; re-entering onAuthMutation would loop into the relay coordinator that just failed.
  onTavroCloudSessionInvalidated(broadcastTavroProfileAuthStatusChanged)
  broadcastTeamPolicyChanges()
  onTavroCloudSignInProgressChanged(broadcastTavroProfileSignInProgressChanged)

  ipcMain.handle(
    'tavroProfiles:createLocal',
    (_event, args?: CreateLocalTavroProfileArgs): CreateLocalTavroProfileResult => {
      const result = createLocalTavroProfile(args)
      initializeNewTavroProfileState(result.profile.id, store.getSettings().telemetry)
      return result
    }
  )

  ipcMain.handle(
    'tavroProfiles:switch',
    async (event, args: SwitchTavroProfileArgs): Promise<SwitchTavroProfileResult> => {
      const profileId = profileIdFromArgs(args)
      const current = getTavroProfileListState()
      if (profileId === current.activeProfileId) {
        return { status: 'already-active' }
      }

      // Flush the source profile before switching the startup index; keep its writer alive through relaunch cleanup.
      await flushActiveProfileBeforeRelaunch(store)
      setActiveTavroProfile(profileId)
      await runBeforeProfileRelaunch(options.onBeforeRelaunch)

      scheduleProfileRelaunch('profile-switch', event.sender)

      return { status: 'relaunching' }
    }
  )

  ipcMain.handle(
    'tavroProfiles:transferProject',
    async (
      event,
      rawArgs: TransferTavroProfileProjectArgs
    ): Promise<TransferTavroProfileProjectResult> => {
      const args = transferProjectArgsFromUnknown(rawArgs)
      const current = getTavroProfileListState()
      if (args.targetProfileId === current.activeProfileId) {
        throw new Error('active_target_tavro_profile_transfer_requires_relaunch')
      }
      if (args.mode === 'move' && args.sourceProfileId === current.activeProfileId) {
        // Finish transfer before relaunch side effects so validation failure cannot strand the app quitting.
        const result = await transferActiveProfileProject(
          args,
          getProfileUserDataPath(),
          store,
          async () => {
            await runBeforeProfileRelaunch(options.onBeforeRelaunch)
            scheduleProfileRelaunch('profile-transfer', event.sender)
          }
        )
        if (result.status === 'transferred') {
          await runBeforeProfileRelaunch(options.onBeforeRelaunch)
          try {
            setActiveTavroProfile(args.targetProfileId)
          } finally {
            // The source has already changed and its writer cannot resume.
            scheduleProfileRelaunch('profile-transfer', event.sender)
          }
          return { ...result, willRelaunch: true }
        }
        return result
      }
      if (args.sourceProfileId !== current.activeProfileId) {
        await store.flushPendingOrThrowAsync({ drainToStableGeneration: false })
        return transferTavroProfileProject(args, getProfileUserDataPath())
      }
      const maintenance = await flushActiveProfileBeforeFileMutation(store)
      try {
        return transferTavroProfileProject(args, getProfileUserDataPath())
      } finally {
        await maintenance.resume()
      }
    }
  )

  ipcMain.handle(
    'tavroProfiles:findProjectProfiles',
    (_event, rawArgs: FindTavroProfileProjectsByPathArgs): FindTavroProfileProjectsByPathResult =>
      findTavroProfileProjectsByPath(
        findProjectsByPathArgsFromUnknown(rawArgs),
        getProfileUserDataPath()
      )
  )

  ipcMain.handle('tavroProfiles:connectCurrent', (): Promise<ConnectCurrentTavroProfileResult> =>
    tavroAccount.connect()
  )

  ipcMain.handle('tavroProfiles:signInProgress', (): TavroCloudSignInProgress | null =>
    getTavroCloudSignInProgress()
  )

  ipcMain.handle('tavroProfiles:cancelSignIn', (): void => cancelTavroCloudSignIn())

  ipcMain.handle(
    'tavroProfiles:createCloudLinked',
    async (
      _event,
      rawArgs?: CreateCloudLinkedTavroProfileArgs
    ): Promise<CreateCloudLinkedTavroProfileResult> =>
      tavroAccount.createCloudLinked(createCloudLinkedProfileArgsFromUnknown(rawArgs), (profileId) =>
        initializeNewTavroProfileState(profileId, store.getSettings().telemetry)
      )
  )

  ipcMain.handle('tavroProfiles:refreshAuth', (): Promise<RefreshCurrentTavroProfileAuthResult> =>
    tavroAccount.refreshAuth()
  )

  ipcMain.handle('tavroProfiles:signOutCurrent', (): Promise<SignOutCurrentTavroProfileResult> =>
    tavroAccount.signOut()
  )

  ipcMain.handle(
    'tavroProfiles:selectOrg',
    async (_event, rawArgs: SelectTavroProfileOrgArgs): Promise<SelectTavroProfileOrgResult> =>
      tavroAccount.selectOrg(orgIdFromUnknown(rawArgs))
  )

  ipcMain.handle(
    'tavroProfiles:openCloudConsole',
    async (_event, rawArgs: unknown): Promise<TavroCloudConsoleOpenResult> => {
      const section =
        typeof rawArgs === 'object' && rawArgs !== null && 'section' in rawArgs
          ? rawArgs.section
          : undefined
      if (!isTavroCloudConsoleSection(section)) {
        return { status: 'failed', error: 'invalid_tavro_cloud_console_section' }
      }
      return tavroAccount.openConsole(section)
    }
  )

  registerTavroProfileOrgMemberHandlers()
}
