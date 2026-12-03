type ProductStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function readAndMigrateProductStorageValue(
  storage: ProductStorage,
  currentKey: string,
  legacyKey: string
): string | null {
  const currentValue = storage.getItem(currentKey)
  if (currentValue !== null) {
    return currentValue
  }

  const legacyValue = storage.getItem(legacyKey)
  if (legacyValue === null) {
    return null
  }

  try {
    storage.setItem(currentKey, legacyValue)
    if (storage.getItem(currentKey) === legacyValue) {
      storage.removeItem(legacyKey)
    }
  } catch (error) {
    console.warn(`Could not migrate Tavro browser storage key ${legacyKey}:`, error)
  }
  return legacyValue
}
