import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setSecretStore, type SecretSealing } from '../../../shared/secure-storage/secret-store'
import { getTavroCloudAuthConfig } from '../cloud-auth/profile-cloud-auth-config'
import type { TavroCloudSessionExchangeResponse } from './profile-cloud-session-exchange'
import type { ActiveTavroProfileState } from '../profile-index-store'
import type * as ProfileCloudClient from '../cloud-auth/profile-cloud-client'
import type * as ArtifactCloudCleanup from '../cloud-auth/profile-artifact-cloud-cleanup'

const { client, cleanup } = vi.hoisted(() => ({
  client: {
    revokeTavroCloudSession: vi.fn(
      async (_config: unknown, _session: { refreshToken: string }) => {}
    )
  },
  // Linking writes the profile index between these two cleanup steps.
  cleanup: { failBeforeIndex: false, failAfterIndex: false }
}))

vi.mock('../cloud-auth/profile-cloud-client', async (importOriginal) => ({
  ...(await importOriginal<typeof ProfileCloudClient>()),
  revokeTavroCloudSession: client.revokeTavroCloudSession
}))
vi.mock('../cloud-auth/profile-artifact-cloud-cleanup', async (importOriginal) => {
  const real = await importOriginal<typeof ArtifactCloudCleanup>()
  const failing = (when: 'failBeforeIndex' | 'failAfterIndex') => () => {
    if (cleanup[when]) {
      throw Object.assign(new Error('EIO: i/o error'), { code: 'EIO' })
    }
  }
  return {
    ...real,
    prepareArtifactCloudCleanup: (...args: Parameters<typeof real.prepareArtifactCloudCleanup>) => {
      failing('failBeforeIndex')()
      real.prepareArtifactCloudCleanup(...args)
    },
    commitArtifactCloudCleanup: (...args: Parameters<typeof real.commitArtifactCloudCleanup>) => {
      failing('failAfterIndex')()
      real.commitArtifactCloudCleanup(...args)
    }
  }
})

import { commitExchangedCloudSession } from './profile-cloud-session-commit'
import {
  beginCloudConnectAttempt,
  supersedeCloudConnectAttempts
} from '../cloud-auth/profile-cloud-connect-attempts'
import { linkTavroProfileToCloud } from '../cloud-auth/profile-cloud-index'
import { readCloudSession, signInCloudSession } from './profile-cloud-session-owner'
import { readFreshTavroCloudSession } from './profile-cloud-session-refresh'
import { saveTavroCloudSession } from './profile-cloud-session-store'
import { ensureActiveTavroProfile } from '../profile-index-store'
import { signOutCurrentTavroProfile } from '../cloud-auth/profile-cloud-service'
import { selectCloudOrg } from '../cloud-org/profile-cloud-org-selection'

const authOrigin = 'https://login.example.test'
const state = getTavroCloudAuthConfig({ TAVRO_CLOUD_API_URL: authOrigin }, false)
if (!state.configured) {
  throw new Error('Missing Tavro fixture config')
}
const config = state.config

function exchangeFor(userId: string, refreshToken: string): TavroCloudSessionExchangeResponse {
  return {
    accessToken: `access-${refreshToken}`,
    refreshToken,
    // Far future: these tests never refresh.
    expiresAt: 4_000_000_000_000,
    organizations: [],
    capabilities: { flags: {}, refreshedAt: 1 },
    cloud: {
      authOrigin,
      userId,
      cloudProfileId: `cp-${userId}`,
      email: `${userId}@example.test`,
      linkedAt: 1
    }
  }
}

function installSealing(sealing: SecretSealing, available = sealing.kind !== 'none'): void {
  setSecretStore({
    isEncryptionAvailable: () => available,
    encryptString: (value) => Buffer.from(`sealed:${value}`),
    decryptString: (cipher) => cipher.toString().slice('sealed:'.length),
    describeProtectionGap: () => null,
    describeSealing: () => sealing
  })
}

let userDataPath = ''
let profileId = ''

function commit(
  exchange: TavroCloudSessionExchangeResponse,
  guards: Parameters<typeof commitExchangedCloudSession>[0]['guards'] = {},
  attempt = beginCloudConnectAttempt()
) {
  return commitExchangedCloudSession({
    config,
    profileId,
    userDataPath,
    attempt,
    exchange,
    guards
  })
}

function storedRefreshToken(): string | null {
  const stored = readCloudSession(profileId, userDataPath)
  return stored.status === 'found' ? stored.session.refreshToken : null
}

async function revokedTokens(): Promise<string[]> {
  await new Promise((resolve) => setImmediate(resolve))
  return client.revokeTavroCloudSession.mock.calls.map(([, session]) => session.refreshToken)
}

function signInAs(exchange: TavroCloudSessionExchangeResponse): void {
  signInCloudSession(profileId, userDataPath, exchange)
  linkTavroProfileToCloud(profileId, exchange.cloud, userDataPath)
}

function linkedUserId(): string | undefined {
  return ensureActiveTavroProfile(userDataPath).profile.cloud?.userId
}

describe('commitExchangedCloudSession', () => {
  beforeEach(() => {
    vi.stubEnv('TAVRO_CLOUD_API_URL', authOrigin)
    userDataPath = mkdtempSync(join(tmpdir(), 'tavro-session-commit-'))
    installSealing({ kind: 'os-keychain' })
    client.revokeTavroCloudSession.mockReset()
    client.revokeTavroCloudSession.mockResolvedValue(undefined)
    cleanup.failBeforeIndex = false
    cleanup.failAfterIndex = false
    profileId = ensureActiveTavroProfile(userDataPath).profile.id
    signInAs(exchangeFor('user-a', 'a-token'))
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    rmSync(userDataPath, { recursive: true, force: true })
  })

  it('switches accounts, stamps the new identity and revokes the replaced session', async () => {
    await expect(commit(exchangeFor('user-b', 'b-token'))).resolves.toMatchObject({
      status: 'committed'
    })

    const stored = readCloudSession(profileId, userDataPath)
    expect(linkedUserId()).toBe('user-b')
    expect(stored.status === 'found' && stored.session.identity).toEqual({
      authOrigin,
      userId: 'user-b',
      cloudProfileId: 'cp-user-b'
    })
    expect(await revokedTokens()).toEqual(['a-token'])
  })

  it('keeps the old account and revokes the new session when linking fails before the index changes', async () => {
    cleanup.failBeforeIndex = true

    await expect(commit(exchangeFor('user-b', 'b-token'))).resolves.toEqual({
      status: 'refused',
      error: 'EIO: i/o error'
    })

    expect(linkedUserId()).toBe('user-a')
    expect(storedRefreshToken()).toBe('a-token')
    expect(await revokedTokens()).toEqual(['b-token'])
  })

  it('finishes the change when linking fails after the index names the new account', async () => {
    cleanup.failAfterIndex = true
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    await expect(commit(exchangeFor('user-b', 'b-token'))).resolves.toMatchObject({
      status: 'committed'
    })

    expect(linkedUserId()).toBe('user-b')
    expect(storedRefreshToken()).toBe('b-token')
    expect(await revokedTokens()).toEqual(['a-token'])
    const active = ensureActiveTavroProfile(userDataPath)
    await expect(readFreshTavroCloudSession(config, active, userDataPath)).resolves.toMatchObject({
      status: 'found',
      session: { refreshToken: 'b-token' }
    })
  })

  it('keeps an unbound pre-upgrade session unusable after a failed sign-in', async () => {
    // Saved before sessions carried an identity.
    const legacy = exchangeFor('user-a', 'legacy-a')
    saveTavroCloudSession(profileId, userDataPath, {
      accessToken: legacy.accessToken,
      refreshToken: legacy.refreshToken,
      expiresAt: legacy.expiresAt,
      organizations: [],
      capabilities: legacy.capabilities
    })
    cleanup.failBeforeIndex = true

    await expect(commit(exchangeFor('user-b', 'b-token'))).resolves.toMatchObject({
      status: 'refused'
    })

    const restored = readCloudSession(profileId, userDataPath)
    expect(restored.status === 'found' && restored.session).toMatchObject({
      refreshToken: 'legacy-a'
    })
    expect(restored.status === 'found' && restored.session.identity).toBeUndefined()
    await expect(
      readFreshTavroCloudSession(config, ensureActiveTavroProfile(userDataPath), userDataPath)
    ).resolves.toEqual({ status: 'reconnect-required' })
  })

  it.each([undefined, 'https://previous.example.test'])(
    'never transmits a credential from %s to a new issuer, even with matching user and profile IDs',
    async (origin) => {
      const previous = exchangeFor('user-a', 'old-issuer-token')
      previous.cloud.authOrigin = origin
      previous.expiresAt = 0
      signInAs(previous)
      const active = ensureActiveTavroProfile(userDataPath)
      const network = vi.fn(() => {
        throw new Error('unexpected credential transmission')
      })
      vi.stubGlobal('fetch', network)
      await expect(readFreshTavroCloudSession(config, active, userDataPath)).resolves.toEqual({
        status: 'reconnect-required'
      })
      await expect(
        selectCloudOrg({ config, active, userDataPath, orgId: 'some-org' })
      ).resolves.toBeNull()
      expect(network).not.toHaveBeenCalled()
      await expect(commit(exchangeFor('user-a', 'new-token'))).resolves.toMatchObject({
        status: 'committed'
      })
      expect(await revokedTokens()).toEqual([])
      signInAs(previous)
      await signOutCurrentTavroProfile(userDataPath)
      expect(await revokedTokens()).toEqual([])
    }
  )

  it('revokes the new session when the ownership guard itself throws', async () => {
    const mayCommit = vi.fn((): string | null => {
      throw Object.assign(new Error('EIO: profile index unreadable'), { code: 'EIO' })
    })

    await expect(commit(exchangeFor('user-b', 'b-token'), { mayCommit })).resolves.toEqual({
      status: 'refused',
      error: 'EIO: profile index unreadable'
    })
    expect(storedRefreshToken()).toBe('a-token')
    expect(await revokedTokens()).toEqual(['b-token'])
  })

  it('never uses a session stamped for a user other than the one the profile is linked to', async () => {
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the fresh-session read uses only profile.id and profile.cloud.
    const active = {
      profile: {
        id: profileId,
        cloud: {
          authOrigin,
          userId: 'user-b',
          cloudProfileId: 'cp-user-b',
          email: 'b@x',
          linkedAt: 1
        }
      }
    } as unknown as ActiveTavroProfileState

    await expect(readFreshTavroCloudSession(config, active, userDataPath)).resolves.toEqual({
      status: 'reconnect-required'
    })
  })

  it('refuses unsealed storage for a strict commit and keeps the old account', async () => {
    installSealing({ kind: 'none', reason: 'the keyring uses basic_text.' }, true)

    await expect(
      commit(exchangeFor('user-b', 'b-token'), { requireSealedStorage: true })
    ).resolves.toEqual({
      status: 'refused',
      error: "Tavro can't save your sign-in on this host: the keyring uses basic_text."
    })
    expect(await revokedTokens()).toEqual(['b-token'])
    expect(linkedUserId()).toBe('user-a')
  })

  it('refuses a strict commit that would only be kept in memory', async () => {
    installSealing({ kind: 'os-keychain' }, false)

    await expect(
      commit(exchangeFor('user-b', 'b-token'), { requireSealedStorage: true })
    ).resolves.toMatchObject({ status: 'refused' })
    expect(await revokedTokens()).toEqual(['b-token'])
  })

  it('still lets the desktop keep a memory-only session when no seal is required', async () => {
    installSealing({ kind: 'os-keychain' }, false)

    await expect(commit(exchangeFor('user-a', 'a2-token'))).resolves.toMatchObject({
      status: 'committed'
    })
    expect(readCloudSession(profileId, userDataPath)).toMatchObject({
      status: 'found',
      persistence: 'memory-only'
    })
  })

  it('drops an exchange the person cancelled, keeping the old account and revoking the new one', async () => {
    const cancelled = new AbortController()
    cancelled.abort()

    await expect(
      commit(exchangeFor('user-b', 'b-token'), { signal: cancelled.signal })
    ).resolves.toEqual({ status: 'cancelled' })
    expect(storedRefreshToken()).toBe('a-token')
    expect(await revokedTokens()).toEqual(['b-token'])
  })

  it('drops an exchange a sign-out superseded, and survives a failing revoke', async () => {
    const attempt = beginCloudConnectAttempt()
    supersedeCloudConnectAttempts()
    client.revokeTavroCloudSession.mockRejectedValue(new Error('offline'))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    await expect(commit(exchangeFor('user-b', 'b-token'), {}, attempt)).resolves.toEqual({
      status: 'cancelled'
    })
    expect(await revokedTokens()).toEqual(['b-token'])
    expect(warn).toHaveBeenCalledWith('[tavro-account] Could not revoke an unused sign-in')
  })

  it('lets the ownership guard refuse a different account before anything is saved', async () => {
    const mayCommit = vi.fn(({ nextUserId }: { nextUserId: string }) =>
      nextUserId === 'user-a' ? null : 'Links belong to A.'
    )

    await expect(commit(exchangeFor('user-b', 'b-token'), { mayCommit })).resolves.toEqual({
      status: 'refused',
      error: 'Links belong to A.'
    })
    expect(storedRefreshToken()).toBe('a-token')
    expect(mayCommit).toHaveBeenCalledWith({
      profileId,
      nextUserId: 'user-b',
      currentUserId: 'user-a'
    })
    await expect(commit(exchangeFor('user-a', 'a2-token'), { mayCommit })).resolves.toMatchObject({
      status: 'committed'
    })
  })
})
