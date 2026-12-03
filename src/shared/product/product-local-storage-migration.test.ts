import { describe, expect, it, vi } from 'vitest'
import { readAndMigrateProductStorageValue } from './product-local-storage-migration'

function memoryStorage(entries: Record<string, string>) {
  const values = new Map(Object.entries(entries))
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
    values
  }
}

describe('product browser-storage migration', () => {
  it('moves the old value to the Tavro key only after the new value is readable', () => {
    const storage = memoryStorage({ 'orca:settings': 'saved' })

    expect(readAndMigrateProductStorageValue(storage, 'tavro:settings', 'orca:settings')).toBe(
      'saved'
    )
    expect(storage.values.get('tavro:settings')).toBe('saved')
    expect(storage.values.has('orca:settings')).toBe(false)
  })

  it('keeps the Tavro value when both names exist', () => {
    const storage = memoryStorage({ 'tavro:settings': 'current', 'orca:settings': 'legacy' })

    expect(readAndMigrateProductStorageValue(storage, 'tavro:settings', 'orca:settings')).toBe(
      'current'
    )
    expect(storage.values.get('orca:settings')).toBe('legacy')
  })

  it('returns the legacy value and leaves it intact when copying fails', () => {
    const storage = memoryStorage({ 'orca:settings': 'saved' })
    vi.spyOn(storage, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    expect(readAndMigrateProductStorageValue(storage, 'tavro:settings', 'orca:settings')).toBe(
      'saved'
    )
    expect(storage.values.get('orca:settings')).toBe('saved')
    expect(warning).toHaveBeenCalledOnce()
  })
})
