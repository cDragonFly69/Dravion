import { describe, expect, it } from 'vitest'
import {
  antigravityAccountIdFromProviderId,
  antigravityModelsFromCatalog,
  buildAntigravityProviders
} from './use-antigravity-provider-sources'

describe('use-antigravity-provider-sources', () => {
  it('maps signed-in Antigravity/Gemini accounts into selectable official providers', () => {
    const result = buildAntigravityProviders({
      accounts: [
        {
          id: 'acct-1',
          email: 'dev@gmail.com',
          subject: 'sub-1',
          authMethod: 'google',
          createdAt: 1,
          updatedAt: 2
        }
      ],
      activeAccountId: 'acct-1',
      selectedAccountId: 'acct-1',
      currentAccount: {
        email: 'dev@gmail.com',
        subject: 'sub-1',
        authMethod: 'google',
        identityKnown: true
      }
    })
    expect(result.providers).toEqual([
      {
        id: 'antigravity-account:acct-1',
        name: 'dev@gmail.com',
        current: true,
        authentication: 'official',
        subscription: true,
        models: []
      }
    ])
    expect(antigravityAccountIdFromProviderId(result.providers[0]?.id)).toBe('acct-1')
  })

  it('falls back to currentAccount when accounts list is empty', () => {
    const result = buildAntigravityProviders({
      accounts: [],
      activeAccountId: null,
      selectedAccountId: null,
      currentAccount: {
        email: 'solo@gmail.com',
        subject: null,
        authMethod: 'google',
        identityKnown: true
      }
    })
    expect(result.providers).toHaveLength(1)
    expect(result.providers[0]?.name).toBe('solo@gmail.com')
    expect(antigravityAccountIdFromProviderId(result.providers[0]?.id)).toBeUndefined()
  })

  it('extracts synced Antigravity account models from host model catalog results', () => {
    expect(antigravityModelsFromCatalog(undefined)).toEqual([])
    expect(antigravityModelsFromCatalog({ origin: 'unknown' })).toEqual([])
    expect(
      antigravityModelsFromCatalog({
        origin: 'probe',
        fetchedAt: 1,
        models: [
          {
            id: 'gemini-4-neon',
            label: 'Gemini 4 Neon',
            isDefault: true,
            efforts: [{ value: 'high', label: 'High' }]
          }
        ]
      })
    ).toEqual([
      {
        id: 'gemini-4-neon',
        label: 'Gemini 4 Neon',
        isDefault: true,
        efforts: [{ value: 'high', label: 'High' }]
      }
    ])
  })
})
