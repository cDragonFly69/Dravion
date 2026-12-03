import AsyncStorage from '@react-native-async-storage/async-storage'
import { isLegacyProductStorageKey, normalizeTavroStorageKey } from './product-storage-key'

let namespaceMigration: Promise<void> | null = null

async function migrateLegacyStorageNamespace(): Promise<void> {
  const legacyKeys = (await AsyncStorage.getAllKeys()).filter(isLegacyProductStorageKey)
  if (legacyKeys.length === 0) {
    return
  }

  const tavroKeys = legacyKeys.map(normalizeTavroStorageKey)
  const [legacyEntries, tavroEntries] = await Promise.all([
    AsyncStorage.multiGet(legacyKeys),
    AsyncStorage.multiGet(tavroKeys)
  ])
  const tavroValues = new Map(tavroEntries)
  const copies = legacyEntries.flatMap(([legacyKey, value]) => {
    const tavroKey = normalizeTavroStorageKey(legacyKey)
    const tavroValue = tavroValues.get(tavroKey)
    return value !== null && (tavroValue === null || tavroValue === undefined)
      ? [[tavroKey, value] as [string, string]]
      : []
  })

  if (copies.length > 0) {
    await AsyncStorage.multiSet(copies)
  }
}

function prepareTavroStorage(): Promise<void> {
  if (namespaceMigration !== null) {
    return namespaceMigration
  }

  const migration = migrateLegacyStorageNamespace()
  const tracked = migration.catch((error: unknown) => {
    if (namespaceMigration === tracked) {
      namespaceMigration = null
    }
    throw error
  })
  namespaceMigration = tracked
  return tracked
}

const TavroStorage = {
  async getItem(key: string): Promise<string | null> {
    await prepareTavroStorage()
    return AsyncStorage.getItem(normalizeTavroStorageKey(key))
  },

  async setItem(key: string, value: string): Promise<void> {
    await prepareTavroStorage()
    return AsyncStorage.setItem(normalizeTavroStorageKey(key), value)
  },

  async removeItem(key: string): Promise<void> {
    await prepareTavroStorage()
    return AsyncStorage.removeItem(normalizeTavroStorageKey(key))
  },

  async multiGet(keys: readonly string[]): Promise<readonly (readonly [string, string | null])[]> {
    await prepareTavroStorage()
    const tavroKeys = keys.map(normalizeTavroStorageKey)
    const values = new Map(await AsyncStorage.multiGet(tavroKeys))
    return keys.map((key, index) => [key, values.get(tavroKeys[index] ?? '') ?? null] as const)
  },

  async multiSet(entries: readonly (readonly [string, string])[]): Promise<void> {
    await prepareTavroStorage()
    return AsyncStorage.multiSet(
      entries.map(([key, value]) => [normalizeTavroStorageKey(key), value])
    )
  }
}

export default TavroStorage
