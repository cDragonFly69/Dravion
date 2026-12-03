import { beforeEach, describe, expect, it, vi } from 'vitest'

const values = vi.hoisted(() => new Map<string, string>())
const asyncStorage = vi.hoisted(() => ({
  getAllKeys: vi.fn(async () => [...values.keys()]),
  getItem: vi.fn(async (key: string) => values.get(key) ?? null),
  multiGet: vi.fn(async (keys: readonly string[]) =>
    keys.map((key) => [key, values.get(key) ?? null] as const)
  ),
  multiSet: vi.fn(async (entries: readonly (readonly [string, string])[]) => {
    for (const [key, value] of entries) {
      values.set(key, value)
    }
  }),
  removeItem: vi.fn(async (key: string) => {
    values.delete(key)
  }),
  setItem: vi.fn(async (key: string, value: string) => {
    values.set(key, value)
  })
}))

vi.mock('@react-native-async-storage/async-storage', () => ({ default: asyncStorage }))

describe('mirrored mobile storage aliases', () => {
  beforeEach(() => {
    values.clear()
    vi.clearAllMocks()
    vi.resetModules()
  })

  it('keeps a migrated legacy key hydrated when the backing store is unavailable', async () => {
    const {
      hydrateMirroredStorage,
      persistMirrored,
      readMirroredStorage,
      retainMirroredStorage
    } = await import('./mirrored-storage-keys')
    const release = retainMirroredStorage(['orca:session'])
    await persistMirrored('orca:session', 'saved-session')
    asyncStorage.multiGet.mockRejectedValueOnce(new Error('storage unavailable'))

    await expect(hydrateMirroredStorage(['orca:session'])).resolves.toBe(true)
    expect(readMirroredStorage(['orca:session'])).toEqual({ 'orca:session': 'saved-session' })
    release()
  })
})
