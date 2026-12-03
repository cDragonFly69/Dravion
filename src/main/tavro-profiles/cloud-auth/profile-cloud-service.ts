import type {
  ConnectCurrentTavroProfileResult,
  CreateCloudLinkedTavroProfileArgs,
  CreateCloudLinkedTavroProfileResult,
  TavroProfileAuthStatus,
  SelectTavroProfileOrgResult,
  SignOutCurrentTavroProfileResult
} from '../../../shared/tavro-profiles/tavro-profiles'
import { ensureActiveTavroProfile } from '../profile-index-store'
import { getTavroCloudAuthConfig, isTavroCloudDevAuthEnabled } from './profile-cloud-auth-config'
import {
  invalidateCloudSessionChanges,
  readLinkedCloudSession,
  signInCloudSession,
  signOutCloudSession
} from '../cloud-session/profile-cloud-session-owner'
import {
  createTavroCloudProfile,
  exchangeTavroCloudAuthCode,
  revokeTavroCloudSession
} from './profile-cloud-client'
import { beginTavroCloudPkceFlow, type TavroCloudBrowserReturn } from './profile-cloud-pkce'
import { tavroCloudCallbackOutcomeOf } from './profile-cloud-callback-page'
import {
  createCloudLinkedTavroProfileRecord,
  unlinkTavroProfileFromCloud
} from './profile-cloud-index'
import { runWithFreshTavroCloudSession } from '../cloud-session/profile-cloud-session-refresh'
import {
  connectDevTavroCloudProfile,
  createDevCloudLinkedTavroProfile,
  selectDevTavroCloudOrg
} from './profile-cloud-dev-service'
import { getTavroProfileAuthStatusFromProfile } from './profile-cloud-auth-status'
import { selectCloudOrg } from '../cloud-org/profile-cloud-org-selection'
import {
  endTavroCloudSignInProgress,
  setTavroCloudSignInLink,
  startTavroCloudSignInProgress
} from './profile-cloud-sign-in-progress'
import { clearRelayRegionPreferenceCache } from '../../runtime/mobile-cloud-relay/region-selection/relay-region-preference'

import {
  commitExchangedCloudSession,
  type CloudSessionCommitGuards
} from '../cloud-session/profile-cloud-session-commit'
import * as connectAttempts from './profile-cloud-connect-attempts'

function invalidateOutstandingCloudConnectAttempts(): number {
  const epoch = connectAttempts.supersedeCloudConnectAttempts()
  endTavroCloudSignInProgress()
  return epoch
}

export function getCurrentTavroProfileAuthStatus(userDataPath: string): TavroProfileAuthStatus {
  return getTavroProfileAuthStatusFromProfile(ensureActiveTavroProfile(userDataPath), userDataPath)
}

export async function connectCurrentTavroProfile(
  userDataPath: string,
  openBrowser: (url: string) => Promise<void>,
  mayCommit?: CloudSessionCommitGuards['mayCommit']
): Promise<ConnectCurrentTavroProfileResult> {
  const active = ensureActiveTavroProfile(userDataPath)
  if (isTavroCloudDevAuthEnabled()) {
    const list = connectDevTavroCloudProfile(active, userDataPath)
    return {
      status: 'connected',
      auth: getCurrentTavroProfileAuthStatus(userDataPath),
      activeProfileId: list.activeProfileId,
      profiles: list.profiles
    }
  }

  const configState = getTavroCloudAuthConfig()
  if (!configState.configured) {
    return {
      status: 'unconfigured',
      auth: getTavroProfileAuthStatusFromProfile(active, userDataPath)
    }
  }

  const attempt = connectAttempts.beginCloudConnectAttempt()
  const browserWait = new AbortController()
  startTavroCloudSignInProgress(attempt, () => browserWait.abort())
  let respondToBrowser: TavroCloudBrowserReturn['respond'] | undefined
  const finish = (result: ConnectCurrentTavroProfileResult): ConnectCurrentTavroProfileResult => {
    respondToBrowser?.(tavroCloudCallbackOutcomeOf(result))
    return result
  }
  try {
    const code = await beginTavroCloudPkceFlow(configState.config, active.profile.id, {
      openBrowser,
      signal: browserWait.signal,
      onAuthorizeUrl: (link) => setTavroCloudSignInLink(attempt, link)
    })
    respondToBrowser = code.respond
    // The browser came back, so its link is spent.
    setTavroCloudSignInLink(attempt, null)
    if (connectAttempts.isCloudConnectAttemptSuperseded(attempt)) {
      return finish({ status: 'cancelled', auth: getCurrentTavroProfileAuthStatus(userDataPath) })
    }
    const exchange = await exchangeTavroCloudAuthCode(configState.config, {
      ...code,
      localProfileId: active.profile.id
    })
    const outcome = await commitExchangedCloudSession({
      config: configState.config,
      profileId: active.profile.id,
      userDataPath,
      attempt,
      exchange,
      guards: { mayCommit }
    })
    if (outcome.status === 'cancelled') {
      return finish({ status: 'cancelled', auth: getCurrentTavroProfileAuthStatus(userDataPath) })
    }
    if (outcome.status === 'refused') {
      return finish({
        status: 'failed',
        auth: getCurrentTavroProfileAuthStatus(userDataPath),
        error: outcome.error
      })
    }
    return finish({
      status: 'connected',
      auth: getCurrentTavroProfileAuthStatus(userDataPath),
      activeProfileId: outcome.list.activeProfileId,
      profiles: outcome.list.profiles
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (
      message === 'tavro_cloud_auth_timeout' &&
      connectAttempts.isNewestCloudConnectAttempt(attempt)
    ) {
      return finish({ status: 'timed-out', auth: getCurrentTavroProfileAuthStatus(userDataPath) })
    }
    if (
      message === 'tavro_cloud_auth_timeout' ||
      message === 'tavro_cloud_auth_denied' ||
      message === 'tavro_cloud_auth_cancelled'
    ) {
      return finish({ status: 'cancelled', auth: getCurrentTavroProfileAuthStatus(userDataPath) })
    }
    return finish({
      status: 'failed',
      auth: getCurrentTavroProfileAuthStatus(userDataPath),
      error: message
    })
  } finally {
    endTavroCloudSignInProgress(attempt)
  }
}

export async function signOutCurrentTavroProfile(
  userDataPath: string
): Promise<SignOutCurrentTavroProfileResult> {
  // Pending browser sign-ins must not relink after explicit sign-out.
  const signOutEpoch = invalidateOutstandingCloudConnectAttempts()
  const active = ensureActiveTavroProfile(userDataPath)
  const configState = getTavroCloudAuthConfig()
  // Fence before network I/O so in-flight refreshes cannot save after sign-out.
  invalidateCloudSessionChanges(active.profile.id, userDataPath)
  if (!isTavroCloudDevAuthEnabled() && configState.configured) {
    const session = readLinkedCloudSession(
      active.profile.id,
      userDataPath,
      active.profile.cloud,
      configState.config.apiBaseUrl
    )
    if (session) {
      await revokeTavroCloudSession(configState.config, session).catch(() => undefined)
    }
  }
  if (connectAttempts.cloudConnectLinkEpoch() > signOutEpoch) {
    const { activeProfileId, profiles } = ensureActiveTavroProfile(userDataPath).index
    const auth = getCurrentTavroProfileAuthStatus(userDataPath)
    return { status: 'signed-out', auth, activeProfileId, profiles }
  }
  signOutCloudSession(active.profile.id, userDataPath)
  const list = unlinkTavroProfileFromCloud(active.profile.id, userDataPath)
  try {
    clearRelayRegionPreferenceCache(userDataPath)
  } catch {
    // A leftover latency cache must not fail the sign-out itself.
  }
  return {
    status: 'signed-out',
    auth: getCurrentTavroProfileAuthStatus(userDataPath),
    activeProfileId: list.activeProfileId,
    profiles: list.profiles
  }
}

export async function createCloudLinkedTavroProfile(
  userDataPath: string,
  args: CreateCloudLinkedTavroProfileArgs
): Promise<CreateCloudLinkedTavroProfileResult> {
  const active = ensureActiveTavroProfile(userDataPath)
  if (isTavroCloudDevAuthEnabled()) {
    const result = createDevCloudLinkedTavroProfile(active, userDataPath, args)
    if (result.status !== 'created') {
      return {
        status: 'reconnect-required',
        auth: getTavroProfileAuthStatusFromProfile(active, userDataPath)
      }
    }
    return {
      status: 'created',
      auth: getCurrentTavroProfileAuthStatus(userDataPath),
      activeProfileId: result.list.activeProfileId,
      profiles: result.list.profiles,
      profile: result.list.profile
    }
  }

  const configState = getTavroCloudAuthConfig()
  if (!configState.configured) {
    return {
      status: 'unconfigured',
      auth: getTavroProfileAuthStatusFromProfile(active, userDataPath)
    }
  }
  try {
    const operation = await runWithFreshTavroCloudSession(
      configState.config,
      active,
      userDataPath,
      (session) => createTavroCloudProfile(configState.config, session, args)
    )
    if (operation.status !== 'ok') {
      return {
        status: 'reconnect-required',
        auth: getTavroProfileAuthStatusFromProfile(active, userDataPath)
      }
    }
    const created = operation.value
    const list = createCloudLinkedTavroProfileRecord(
      created.cloud,
      { name: args.name },
      userDataPath
    )
    signInCloudSession(list.profile.id, userDataPath, created)
    return {
      status: 'created',
      auth: getCurrentTavroProfileAuthStatus(userDataPath),
      activeProfileId: list.activeProfileId,
      profiles: list.profiles,
      profile: list.profile
    }
  } catch (error) {
    return {
      status: 'failed',
      auth: getCurrentTavroProfileAuthStatus(userDataPath),
      error: error instanceof Error ? error.message : String(error)
    }
  }
}

export async function selectCurrentTavroProfileOrg(
  userDataPath: string,
  orgId: string
): Promise<SelectTavroProfileOrgResult> {
  const active = ensureActiveTavroProfile(userDataPath)
  if (isTavroCloudDevAuthEnabled()) {
    const result = selectDevTavroCloudOrg(active, userDataPath, orgId)
    if (result.status !== 'updated') {
      return {
        status: 'reconnect-required',
        auth: getTavroProfileAuthStatusFromProfile(active, userDataPath)
      }
    }
    return {
      status: 'selected',
      auth: getCurrentTavroProfileAuthStatus(userDataPath),
      activeProfileId: result.list.activeProfileId,
      profiles: result.list.profiles
    }
  }

  const configState = getTavroCloudAuthConfig()
  if (!configState.configured) {
    return {
      status: 'unconfigured',
      auth: getTavroProfileAuthStatusFromProfile(active, userDataPath)
    }
  }
  try {
    const list = await selectCloudOrg({
      config: configState.config,
      active,
      userDataPath,
      orgId
    })
    if (!list) {
      return {
        status: 'reconnect-required',
        auth: getTavroProfileAuthStatusFromProfile(active, userDataPath)
      }
    }
    return {
      status: 'selected',
      auth: getCurrentTavroProfileAuthStatus(userDataPath),
      activeProfileId: list.activeProfileId,
      profiles: list.profiles
    }
  } catch (error) {
    return {
      status: 'failed',
      auth: getCurrentTavroProfileAuthStatus(userDataPath),
      error: error instanceof Error ? error.message : String(error)
    }
  }
}
