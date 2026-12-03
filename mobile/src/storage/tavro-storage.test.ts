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

describe('Tavro local storage namespace', () => {
  beforeEach(() => {
    values.clear()
    vi.clearAllMocks()
    vi.resetModules()
  })

  it('copies legacy values once without replacing values already written under Tavro', async () => {
    values.set('orca:appearance', 'dark')
    values.set('tavro:appearance', 'light')
    values.set('orca:uiLanguage', 'zh')

    const { default: storage } = await import('./tavro-storage')

    await expect(storage.getItem('tavro:appearance')).resolves.toBe('light')
    await expect(storage.getItem('tavro:uiLanguage')).resolves.toBe('zh')
    expect(values.get('tavro:appearance')).toBe('light')
    expect(values.get('orca:appearance')).toBe('dark')
    expect(values.get('orca:uiLanguage')).toBe('zh')
  })

  it('writes legacy callers into the Tavro namespace after migration', async () => {
    values.set('orca:terminalTextScale', '1.2')

    const { default: storage } = await import('./tavro-storage')

    await storage.setItem('orca:terminalTextScale', '1.4')

    expect(values.get('tavro:terminalTextScale')).toBe('1.4')
    expect(values.get('orca:terminalTextScale')).toBe('1.2')
  })
})
