import type { ConnectCurrentTavroProfileResult } from '../../../shared/tavro-profiles/tavro-profiles'
import type { TavroCloudAuthConfig } from './profile-cloud-auth-config'
import { exchangeTavroCloudAuthCode } from './profile-cloud-client'
import { beginCloudConnectAttempt } from './profile-cloud-connect-attempts'
import type { TavroCloudAuthorizationCode } from './profile-cloud-pkce'
import { getCurrentTavroProfileAuthStatus } from './profile-cloud-service'
import {
  commitExchangedCloudSession,
  type CloudSessionCommitGuards
} from '../cloud-session/profile-cloud-session-commit'
import { ensureActiveTavroProfile } from '../profile-index-store'

/** Redeems a code whose browser leg ran on another device; the verifier never left this host. */
export async function signInCurrentTavroProfileWithCode(
  userDataPath: string,
  config: TavroCloudAuthConfig,
  code: TavroCloudAuthorizationCode,
  guards: CloudSessionCommitGuards = {}
): Promise<ConnectCurrentTavroProfileResult> {
  const active = ensureActiveTavroProfile(userDataPath)
  const attempt = beginCloudConnectAttempt()
  const auth = () => getCurrentTavroProfileAuthStatus(userDataPath)
  let exchange: Awaited<ReturnType<typeof exchangeTavroCloudAuthCode>>
  try {
    exchange = await exchangeTavroCloudAuthCode(config, {
      ...code,
      localProfileId: active.profile.id
    })
  } catch (error) {
    return {
      status: 'failed',
      auth: auth(),
      error: error instanceof Error ? error.message : String(error)
    }
  }
  const outcome = await commitExchangedCloudSession({
    config,
    profileId: active.profile.id,
    userDataPath,
    attempt,
    exchange,
    guards
  })
  if (outcome.status === 'cancelled') {
    return { status: 'cancelled', auth: auth() }
  }
  if (outcome.status === 'refused') {
    return { status: 'failed', auth: auth(), error: outcome.error }
  }
  return {
    status: 'connected',
    auth: auth(),
    activeProfileId: outcome.list.activeProfileId,
    profiles: outcome.list.profiles
  }
}
