export const ACCOUNT_PROVIDER_IDS = [
  'claude',
  'codex',
  'antigravity',
  'opencode',
  'devin',
  'opencode-go',
  'minimax',
  'grok',
  'cursor',
  'zcode'
] as const

export type AccountProviderId = (typeof ACCOUNT_PROVIDER_IDS)[number]

export const DEFAULT_HIDDEN_ACCOUNT_PROVIDERS: readonly AccountProviderId[] =
  ACCOUNT_PROVIDER_IDS.filter((id) => id !== 'claude' && id !== 'codex')

type PreferencesStorage = Pick<Storage, 'getItem' | 'setItem'>

function storageKey(ownerKey: string): string {
  // Presentation preferences belong to this client and account owner, never to account credentials.
  return `dravion.accounts.providers.v1:${ownerKey}`
}

export function readHiddenAccountProviders(
  storage: PreferencesStorage,
  ownerKey: string
): readonly AccountProviderId[] {
  const raw = storage.getItem(storageKey(ownerKey))
  if (raw === null) {
    return DEFAULT_HIDDEN_ACCOUNT_PROVIDERS
  }
  const value: unknown = JSON.parse(raw)
  if (!Array.isArray(value) || !value.every((id) => typeof id === 'string')) {
    throw new Error('Invalid account provider visibility preferences')
  }
  return ACCOUNT_PROVIDER_IDS.filter((id) => value.includes(id))
}

export function writeHiddenAccountProviders(
  storage: PreferencesStorage,
  ownerKey: string,
  hidden: readonly AccountProviderId[]
): void {
  storage.setItem(storageKey(ownerKey), JSON.stringify(hidden))
}
