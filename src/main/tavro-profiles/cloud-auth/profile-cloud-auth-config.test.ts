import { afterEach, describe, expect, it } from 'vitest'
import { installFakeAppEnvironment } from '../../../../config/scripts/test-runtime/environment/vitest-host-ports-setup'
import { hasAppEnvironment } from '../../../shared/app-lifecycle/app-environment'
import deployment from '../../../shared/product/tavro-cloud.json'
import { isTavroCloudSignInPage } from '../../../shared/tavro-account-server-sign-in'
import { resolveArtifactCloudApiUrl } from '../../artifacts/artifact-cloud-config'
import {
  allowsPlaintextTavroCloudSession,
  getTavroCloudAuthConfig,
  getTavroPushGatewayUrl,
  isTavroCloudDevAuthEnabled
} from './profile-cloud-auth-config'

const DEV_OVERRIDES = {
  TAVRO_CLOUD_API_URL: 'http://127.0.0.1:8787',
  TAVRO_CLOUD_CLIENT_ID: 'local-client',
  TAVRO_CLOUD_DEV_AUTH: '1',
  TAVRO_CLOUD_ALLOW_PLAINTEXT_SESSION: '1'
}

describe('Tavro cloud auth config read from the installed app environment', () => {
  afterEach(() => installFakeAppEnvironment())

  it('refuses dev auth, plaintext sessions and HTTP endpoints in a packaged host', () => {
    installFakeAppEnvironment({ isPackaged: () => true })

    expect(isTavroCloudDevAuthEnabled(DEV_OVERRIDES)).toBe(false)
    expect(allowsPlaintextTavroCloudSession(DEV_OVERRIDES)).toBe(false)
    expect(getTavroCloudAuthConfig(DEV_OVERRIDES, true, { ...deployment, authOrigin: '' })).toEqual(
      {
        configured: false,
        setupMessage: 'Tavro Cloud sign-in is not configured for this build.'
      }
    )
    expect(getTavroPushGatewayUrl({ TAVRO_PUSH_GATEWAY_URL: 'http://127.0.0.1:9000' })).toBe(
      'https://push.onorca.dev'
    )
  })

  it('pins packaged sign-in, mobile approval and credentialed sharing to the release origins', () => {
    const build = {
      ...deployment,
      authOrigin: 'https://login.example.test',
      relayOrigin: 'https://relay.example.test',
      sharingOrigin: 'https://share.example.test'
    }
    const config = getTavroCloudAuthConfig(
      { ...DEV_OVERRIDES, TAVRO_CLOUD_REFRESH_URL: 'https://other.example.test/refresh' },
      true,
      build
    )
    expect(config).toMatchObject({
      configured: true,
      config: {
        clientId: 'tavro-desktop',
        authorizeEndpoint: 'https://login.example.test/v1/desktop/auth/authorize',
        refreshEndpoint: 'https://login.example.test/v1/desktop/auth/refresh',
        relayDirectorUrl: 'https://relay.example.test'
      }
    })
    expect(isTavroCloudSignInPage('https://login.example.test/device', build.authOrigin)).toBe(true)
    expect(
      isTavroCloudSignInPage(
        'https://login.example.test@other.example.test/device',
        build.authOrigin
      )
    ).toBe(false)
    expect(isTavroCloudSignInPage('https://login.onorca.dev/device', '')).toBe(false)
    expect(
      getTavroCloudAuthConfig({}, true, { ...build, authOrigin: 'https://login.onorca.dev' })
        .configured
    ).toBe(false)
    expect(
      resolveArtifactCloudApiUrl(
        undefined,
        { TAVRO_ARTIFACTS_API_URL: 'https://share.onorca.dev' },
        true,
        build
      )
    ).toBe('https://share.example.test')
    expect(() => resolveArtifactCloudApiUrl('https://share.onorca.dev', {}, true, build)).toThrow()
  })

  it('allows the dev overrides in an unpackaged host', () => {
    installFakeAppEnvironment({ isPackaged: () => false })

    expect(isTavroCloudDevAuthEnabled(DEV_OVERRIDES)).toBe(true)
    expect(allowsPlaintextTavroCloudSession(DEV_OVERRIDES)).toBe(true)
    expect(getTavroCloudAuthConfig(DEV_OVERRIDES)).toMatchObject({
      configured: true,
      config: { apiBaseUrl: 'http://127.0.0.1:8787', clientId: 'local-client' }
    })
    expect(getTavroCloudAuthConfig({}, false, { ...deployment, authOrigin: '' })).toMatchObject({
      configured: false
    })
  })

  it('reads as unpackaged when no app environment is installed, as a bare Node import did', () => {
    // Test setup installs a fake environment, and there is no uninstall API.
    Reflect.deleteProperty(globalThis, Symbol.for('tavro.host.appEnvironment'))
    expect(hasAppEnvironment()).toBe(false)

    expect(isTavroCloudDevAuthEnabled(DEV_OVERRIDES)).toBe(true)
    expect(getTavroCloudAuthConfig({}, undefined, { ...deployment, authOrigin: '' })).toMatchObject(
      { configured: false }
    )
  })
})
