import { getSecretStore, type SecretStore } from '../../../shared/secure-storage/secret-store'
import { allowsPlaintextTavroCloudSession } from '../cloud-auth/profile-cloud-auth-config'
import type { TavroCloudSession, TavroCloudSessionReadResult } from './profile-cloud-session-store'
import type { TavroCloudOrgSummary } from '../../../shared/tavro-profiles/tavro-profiles'

// tavrod's host-key seal gets its own tag so a data folder shared with a desktop fails clearly, not as a decrypt error.
type SealedSessionFormat = 'electron-safe-storage-v1' | 'tavrod-host-key-v1'

export function sealedSessionFormat(secrets: SecretStore): SealedSessionFormat {
  return secrets.describeSealing?.().kind === 'host-key'
    ? 'tavrod-host-key-v1'
    : 'electron-safe-storage-v1'
}

export type PersistedEncryptedSession = {
  version: 1
  format: SealedSessionFormat
  savedAt: number
  ciphertext: string
}

export type PersistedPlaintextSession = {
  version: 1
  format: 'dev-plaintext-v1'
  savedAt: number
  session: TavroCloudSession
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isTavroCloudSession(value: unknown): value is TavroCloudSession {
  if (!isObject(value) || !isObject(value.capabilities) || !isObject(value.capabilities.flags)) {
    return false
  }
  if (value.organizations !== undefined && !isTavroCloudOrganizations(value.organizations)) {
    return false
  }
  if (
    value.identity !== undefined &&
    !(
      isObject(value.identity) &&
      (value.identity.authOrigin === undefined || typeof value.identity.authOrigin === 'string') &&
      typeof value.identity.userId === 'string' &&
      typeof value.identity.cloudProfileId === 'string'
    )
  ) {
    return false
  }
  return (
    typeof value.accessToken === 'string' &&
    value.accessToken.length > 0 &&
    typeof value.refreshToken === 'string' &&
    value.refreshToken.length > 0 &&
    typeof value.expiresAt === 'number' &&
    Number.isFinite(value.expiresAt) &&
    typeof value.capabilities.refreshedAt === 'number' &&
    Number.isFinite(value.capabilities.refreshedAt)
  )
}

function isTavroCloudOrganizations(value: unknown): value is TavroCloudOrgSummary[] {
  if (!Array.isArray(value)) {
    return false
  }
  return value.every((organization) => {
    if (!isObject(organization)) {
      return false
    }
    return (
      typeof organization.orgId === 'string' &&
      organization.orgId.length > 0 &&
      typeof organization.name === 'string' &&
      organization.name.length > 0 &&
      (organization.role === undefined || typeof organization.role === 'string')
    )
  })
}

export function decodeStoredTavroCloudSession(contents: string): TavroCloudSessionReadResult {
  const parsed: unknown = JSON.parse(contents)
  if (!isObject(parsed) || parsed.version !== 1) {
    return { status: 'decrypt-failed', persistence: 'none', error: 'Unsupported session format.' }
  }
  if (parsed.format === 'electron-safe-storage-v1' || parsed.format === 'tavrod-host-key-v1') {
    const secrets = getSecretStore()
    if (parsed.format !== sealedSessionFormat(secrets)) {
      return {
        status: 'decrypt-failed',
        persistence: 'none',
        error:
          parsed.format === 'tavrod-host-key-v1'
            ? "This Tavro account sign-in was saved by Tavro's headless server. Sign in again here."
            : 'This Tavro account sign-in was saved by the Tavro app. Sign in again on this server.'
      }
    }
    if (!secrets.isEncryptionAvailable()) {
      return {
        status: 'decrypt-failed',
        persistence: 'none',
        error: 'OS-backed encryption is unavailable.'
      }
    }
    if (typeof parsed.ciphertext !== 'string') {
      return { status: 'decrypt-failed', persistence: 'none', error: 'Invalid saved session.' }
    }
    const decrypted = secrets.decryptString(Buffer.from(parsed.ciphertext, 'base64'))
    const session: unknown = JSON.parse(decrypted)
    if (!isTavroCloudSession(session)) {
      return { status: 'decrypt-failed', persistence: 'none', error: 'Invalid saved session.' }
    }
    return { status: 'found', session, persistence: 'encrypted' }
  }
  if (parsed.format === 'dev-plaintext-v1' && allowsPlaintextTavroCloudSession()) {
    if (!isTavroCloudSession(parsed.session)) {
      return { status: 'decrypt-failed', persistence: 'none', error: 'Invalid saved session.' }
    }
    return { status: 'found', session: parsed.session, persistence: 'dev-plaintext' }
  }
  return { status: 'decrypt-failed', persistence: 'none', error: 'Unsafe session format.' }
}
