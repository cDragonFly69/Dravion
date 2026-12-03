import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEVICE_STORE_KEY_ITEM } from '../device-store/device-store-key'

const secureValues = vi.hoisted(() => new Map<string, string>())
const storageValues = vi.hoisted(() => new Map<string, string>())
const platform = vi.hoisted(() => ({ OS: 'ios' }))
const secureStore = vi.hoisted(() => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'unlocked-this-device-only',
  getItemAsync: vi.fn(
    async (key: string, options?: { keychainService?: string }) =>
      secureValues.get(`${options?.keychainService ?? 'default'}|${key}`) ?? null
  ),
  setItemAsync: vi.fn(
    async (key: string, value: string, options?: { keychainService?: string }) => {
      secureValues.set(`${options?.keychainService ?? 'default'}|${key}`, value)
    }
  ),
  deleteItemAsync: vi.fn(async (key: string, options?: { keychainService?: string }) => {
    secureValues.delete(`${options?.keychainService ?? 'default'}|${key}`)
  })
}))
const asyncStorage = vi.hoisted(() => ({
  getItem: vi.fn(async (key: string) => storageValues.get(key) ?? null),
  setItem: vi.fn(async (key: string, value: string) => {
    storageValues.set(key, value)
  }),
  removeItem: vi.fn(async (key: string) => {
    storageValues.delete(key)
  })
}))

vi.mock('expo-secure-store', () => secureStore)
vi.mock('react-native', () => ({ Platform: platform }))
vi.mock('../storage/tavro-storage', () => ({ default: asyncStorage }))

function secretKey(service: string, key: string): string {
  return `${service}|${key}`
}

describe('pairing keychain product identity migration', () => {
  beforeEach(() => {
    secureValues.clear()
    storageValues.clear()
    platform.OS = 'ios'
    vi.clearAllMocks()
    vi.resetModules()
  })

  it('copies old Orca credentials to Tavro before removing the old secure item', async () => {
    const legacyKey = 'orca.mobile-relay.credentials.host-1'
    const tavroKey = 'tavro.mobile-relay.credentials.host-1'
    secureValues.set(secretKey('default', legacyKey), 'encrypted-credential')

    const { readPairingKeychainItem } = await import('./pairing-keychain')

    await expect(readPairingKeychainItem(tavroKey)).resolves.toBe('encrypted-credential')
    expect(secureValues.get(secretKey('default', tavroKey))).toBe('encrypted-credential')
    expect(secureValues.has(secretKey('default', legacyKey))).toBe(false)
  })

  it('keeps encrypted device-store data readable after moving its key item', async () => {
    const legacyKey = 'orca.device-store-key.v1'
    secureValues.set(secretKey('default', legacyKey), 'device-store-encryption-key')

    const { readPairingKeychainItem } = await import('./pairing-keychain')

    await expect(readPairingKeychainItem(DEVICE_STORE_KEY_ITEM)).resolves.toBe(
      'device-store-encryption-key'
    )
    expect(DEVICE_STORE_KEY_ITEM).toBe('tavro.device-store-key.v1')
    expect(secureValues.get(secretKey('default', DEVICE_STORE_KEY_ITEM))).toBe(
      'device-store-encryption-key'
    )
    expect(secureValues.has(secretKey('default', legacyKey))).toBe(false)
  })

  it('reads and moves credentials from the prior Android service generation', async () => {
    platform.OS = 'android'
    storageValues.set('tavro:pairing-keychain-generation', '1')
    const legacyKey = 'orca.mobile-relay.credentials.host-2'
    const tavroKey = 'tavro.mobile-relay.credentials.host-2'
    secureValues.set(secretKey('orca.pairing.v1', legacyKey), 'encrypted-credential')

    const { readPairingKeychainItem } = await import('./pairing-keychain')

    await expect(readPairingKeychainItem(tavroKey)).resolves.toBe('encrypted-credential')
    expect(secureValues.get(secretKey('tavro.pairing.v1', tavroKey))).toBe('encrypted-credential')
    expect(secureValues.has(secretKey('orca.pairing.v1', legacyKey))).toBe(false)
  })

  it('deletes both namespaces so removed credentials cannot reappear', async () => {
    storageValues.set('tavro:pairing-keychain-generation', '1')
    const legacyKey = 'orca.mobile-relay.credentials.host-3'
    const tavroKey = 'tavro.mobile-relay.credentials.host-3'
    secureValues.set(secretKey('default', legacyKey), 'old-secret')
    secureValues.set(secretKey('default', tavroKey), 'new-secret')
    secureValues.set(secretKey('orca.pairing.v1', legacyKey), 'rotated-old-secret')

    const { deletePairingKeychainItem } = await import('./pairing-keychain')

    await deletePairingKeychainItem(tavroKey)

    expect(secureValues.has(secretKey('default', legacyKey))).toBe(false)
    expect(secureValues.has(secretKey('default', tavroKey))).toBe(false)
    expect(secureValues.has(secretKey('orca.pairing.v1', legacyKey))).toBe(false)
  })
})
