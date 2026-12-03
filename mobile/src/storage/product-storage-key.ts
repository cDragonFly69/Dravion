const LEGACY_STORAGE_PREFIX = 'orca:'
const TAVRO_STORAGE_PREFIX = 'tavro:'

export function isLegacyProductStorageKey(key: string): boolean {
  return key.startsWith(LEGACY_STORAGE_PREFIX)
}

export function normalizeTavroStorageKey(key: string): string {
  return key.startsWith(LEGACY_STORAGE_PREFIX)
    ? `${TAVRO_STORAGE_PREFIX}${key.slice(LEGACY_STORAGE_PREFIX.length)}`
    : key
}

export function legacyProductStorageKey(key: string): string {
  return key.startsWith(TAVRO_STORAGE_PREFIX)
    ? `${LEGACY_STORAGE_PREFIX}${key.slice(TAVRO_STORAGE_PREFIX.length)}`
    : key
}
