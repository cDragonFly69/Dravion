import { describe, expect, it } from 'vitest'
import {
  DEFAULT_HIDDEN_ACCOUNT_PROVIDERS,
  readHiddenAccountProviders,
  writeHiddenAccountProviders
} from './account-provider-preferences'

function storage() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    }
  }
}

describe('provider view preferences', () => {
  it('keeps an explicit empty hidden list and isolates each account owner', () => {
    const saved = storage()
    expect(readHiddenAccountProviders(saved, 'local')).toEqual(DEFAULT_HIDDEN_ACCOUNT_PROVIDERS)
    writeHiddenAccountProviders(saved, 'local', [])
    writeHiddenAccountProviders(saved, 'remote:one', ['codex'])
    expect(readHiddenAccountProviders(saved, 'local')).toEqual([])
    expect(readHiddenAccountProviders(saved, 'remote:one')).toEqual(['codex'])
    expect(readHiddenAccountProviders(saved, 'remote:two')).toEqual(
      DEFAULT_HIDDEN_ACCOUNT_PROVIDERS
    )
  })

  it('deduplicates known providers and tolerates identifiers from a newer client', () => {
    expect(
      readHiddenAccountProviders(
        { getItem: () => '["codex","future-provider","codex"]', setItem() {} },
        'local'
      )
    ).toEqual(['codex'])
  })

  it('surfaces corrupted preferences and write failures instead of reporting a saved view', () => {
    const corrupted = { getItem: () => '{"hidden":true}', setItem() {} }
    expect(() => readHiddenAccountProviders(corrupted, 'local')).toThrow(
      'Invalid account provider visibility preferences'
    )
    expect(() =>
      readHiddenAccountProviders({ ...corrupted, getItem: () => '{' }, 'local')
    ).toThrow()
    expect(() =>
      writeHiddenAccountProviders(
        {
          getItem: () => null,
          setItem() {
            throw new Error('Storage blocked')
          }
        },
        'local',
        ['claude']
      )
    ).toThrow('Storage blocked')
  })
})
