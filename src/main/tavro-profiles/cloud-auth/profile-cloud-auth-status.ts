import type { TavroProfileAuthStatus } from '../../../shared/tavro-profiles/tavro-profiles'
import type { ActiveTavroProfileState } from '../profile-index-store'
import {
  currentTavroSessionOrigin,
  getTavroCloudAuthConfig,
  isTavroCloudDevAuthEnabled
} from './profile-cloud-auth-config'
import { readCloudSession } from '../cloud-session/profile-cloud-session-owner'
import { sessionBelongsToProfile } from '../cloud-session/profile-cloud-session-identity'

export function getTavroProfileAuthStatusFromProfile(
  active: ActiveTavroProfileState,
  userDataPath: string
): TavroProfileAuthStatus {
  const configState = getTavroCloudAuthConfig()
  const devAuthEnabled = isTavroCloudDevAuthEnabled()
  const configured = configState.configured || devAuthEnabled
  const authOrigin = currentTavroSessionOrigin(configState, devAuthEnabled)
  const cloud =
    authOrigin && active.profile.cloud?.authOrigin === authOrigin ? active.profile.cloud : undefined
  if (!cloud) {
    return {
      activeProfileId: active.profile.id,
      configured,
      state: configured ? 'local' : 'unconfigured',
      persistence: 'none',
      setupMessage: configured ? undefined : configState.setupMessage
    }
  }

  const session = readCloudSession(active.profile.id, userDataPath)
  if (session.status === 'found' && !sessionBelongsToProfile(session.session, cloud, authOrigin)) {
    return {
      activeProfileId: active.profile.id,
      configured,
      state: 'reconnect-required',
      persistence: 'none',
      cloud,
      credentialError: 'The saved sign-in belongs to a different Tavro account. Sign in again.'
    }
  }
  if (session.status === 'found') {
    return {
      activeProfileId: active.profile.id,
      configured,
      state: 'connected',
      persistence: session.persistence,
      cloud,
      organizations: session.session.organizations,
      capabilities: session.session.capabilities
    }
  }

  return {
    activeProfileId: active.profile.id,
    configured,
    state: 'reconnect-required',
    persistence: 'none',
    cloud,
    credentialError:
      session.status === 'decrypt-failed' || session.status === 'unreadable'
        ? session.error
        : undefined
  }
}
