import { cleanCloudServiceUrl } from '../../../shared/network/cloud-service-url'
import deployment from '../../../shared/product/tavro-cloud.json'
import { tavroCloudOrigin } from '../../../shared/product/tavro-cloud-origin'
import { resolvePushGatewayOrigin } from '../../runtime/push/push-gateway-origin'
import { getAppEnvironment, hasAppEnvironment } from '../../../shared/app-lifecycle/app-environment'

export type TavroCloudAuthConfig = {
  apiBaseUrl: string
  authorizeEndpoint: string
  sessionEndpoint: string
  refreshEndpoint: string
  capabilitiesEndpoint: string
  profileEndpoint: string
  orgEndpoint: string
  logoutEndpoint: string
  relayTokenEndpoint: string
  connectorTokenEndpoint: string
  relayDirectorUrl: string | null
  clientId: string
  scope: string
}

const DEFAULT_SCOPE = 'openid profile email offline_access'
export const DEV_TAVRO_SESSION_ORIGIN = 'tavro:development'

// Packaged main omits NODE_ENV; use packaged status to gate development auth overrides.
// No installed environment (a bare Node import) reads as unpackaged, as Electron's absent `app` did.
export function isPackagedTavroBuild(): boolean {
  return hasAppEnvironment() && getAppEnvironment().isPackaged()
}

function authEndpoint(
  origin: string,
  path: string,
  override: string | undefined,
  allowLoopbackHttp: boolean
): string {
  if (!override?.trim()) {
    return new URL(path, origin).toString()
  }
  const cleaned = cleanCloudServiceUrl(override, allowLoopbackHttp)
  const url = cleaned ? new URL(cleaned) : null
  if (!url || url.origin !== origin || url.username || url.password) {
    throw new Error('Tavro account endpoints must belong to the configured sign-in origin.')
  }
  return url.toString()
}

export function getTavroCloudAuthConfig(
  env: NodeJS.ProcessEnv = process.env,
  packaged: boolean = isPackagedTavroBuild(),
  build = deployment
):
  | { configured: true; config: TavroCloudAuthConfig }
  | { configured: false; setupMessage: string } {
  // An installed host and its phone trust the deployment bundled into their releases.
  const overrides = packaged ? {} : env
  const allowLoopbackHttp = !packaged
  const apiBaseUrl = tavroCloudOrigin(
    overrides.TAVRO_CLOUD_API_URL ?? build.authOrigin,
    allowLoopbackHttp
  )
  const clientId = (overrides.TAVRO_CLOUD_CLIENT_ID ?? build.desktopClientId).trim()
  if (!apiBaseUrl || !clientId) {
    return {
      configured: false,
      setupMessage: 'Tavro Cloud sign-in is not configured for this build.'
    }
  }

  const endpoint = (value: string | undefined, path: string) =>
    authEndpoint(apiBaseUrl, path, value, allowLoopbackHttp)
  const authorizeBase = overrides.TAVRO_CLOUD_AUTH_URL
  if (authorizeBase && tavroCloudOrigin(authorizeBase, allowLoopbackHttp) !== apiBaseUrl) {
    throw new Error('Tavro authorization must use the configured sign-in origin.')
  }
  return {
    configured: true,
    config: {
      apiBaseUrl,
      authorizeEndpoint: endpoint(
        overrides.TAVRO_CLOUD_AUTHORIZE_URL,
        '/v1/desktop/auth/authorize'
      ),
      sessionEndpoint: endpoint(overrides.TAVRO_CLOUD_SESSION_URL, '/v1/desktop/auth/session'),
      refreshEndpoint: endpoint(overrides.TAVRO_CLOUD_REFRESH_URL, '/v1/desktop/auth/refresh'),
      capabilitiesEndpoint: endpoint(
        overrides.TAVRO_CLOUD_CAPABILITIES_URL,
        '/v1/desktop/auth/capabilities'
      ),
      profileEndpoint: endpoint(overrides.TAVRO_CLOUD_PROFILE_URL, '/v1/desktop/auth/profile'),
      orgEndpoint: endpoint(overrides.TAVRO_CLOUD_ORG_URL, '/v1/desktop/auth/org'),
      logoutEndpoint: endpoint(overrides.TAVRO_CLOUD_LOGOUT_URL, '/v1/desktop/auth/logout'),
      relayTokenEndpoint: endpoint(
        overrides.TAVRO_CLOUD_RELAY_TOKEN_URL,
        '/v1/desktop/auth/relay-token'
      ),
      connectorTokenEndpoint: endpoint(
        overrides.TAVRO_CLOUD_CONNECTOR_TOKEN_URL,
        '/v1/desktop/auth/connector-token'
      ),
      relayDirectorUrl: tavroCloudOrigin(
        overrides.TAVRO_RELAY_URL ?? build.relayOrigin,
        allowLoopbackHttp
      ),
      clientId,
      scope: overrides.TAVRO_CLOUD_AUTH_SCOPE?.trim() || DEFAULT_SCOPE
    }
  }
}

/** Host-key authentication keeps phone push available without a signed-in account. */
export function getTavroPushGatewayUrl(
  env: NodeJS.ProcessEnv = process.env,
  packaged: boolean = isPackagedTavroBuild()
): string {
  return resolvePushGatewayOrigin(env, packaged)
}

export function allowsPlaintextTavroCloudSession(
  env: NodeJS.ProcessEnv = process.env,
  packaged: boolean = isPackagedTavroBuild()
): boolean {
  return (
    env.TAVRO_CLOUD_ALLOW_PLAINTEXT_SESSION === '1' && env.NODE_ENV !== 'production' && !packaged
  )
}

export function isTavroCloudDevAuthEnabled(
  env: NodeJS.ProcessEnv = process.env,
  packaged: boolean = isPackagedTavroBuild()
): boolean {
  return env.TAVRO_CLOUD_DEV_AUTH === '1' && env.NODE_ENV !== 'production' && !packaged
}

export function currentTavroSessionOrigin(
  config = getTavroCloudAuthConfig(),
  devAuthEnabled = isTavroCloudDevAuthEnabled()
): string | undefined {
  if (devAuthEnabled) {
    return DEV_TAVRO_SESSION_ORIGIN
  }
  return config.configured ? config.config.apiBaseUrl : undefined
}
