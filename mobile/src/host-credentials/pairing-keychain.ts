import AsyncStorage from '../storage/tavro-storage'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

// Why: WHEN_UNLOCKED_THIS_DEVICE_ONLY keeps pairing credentials off iCloud Keychain and backup restores.
const BASE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY
}

const GENERATION_STORAGE_KEY = 'tavro:pairing-keychain-generation'
const PRESENCE_STORAGE_PREFIX = 'tavro:pairing-keychain-presence:'
const SERVICE_PREFIX = 'tavro.pairing.v'
const LEGACY_SERVICE_PREFIX = 'orca.pairing.v'
const TAVRO_KEY_PREFIX = 'tavro.'
const LEGACY_KEY_PREFIX = 'orca.'
// Why: every generation adds one read probe per miss; bound pathological recovery cost.
const MAX_GENERATION = 8

// A new keychain service selects a fresh Android alias to recover alias-local encryption faults (#6600).
function serviceForGeneration(generation: number): string | undefined {
  // Why: generation 0 must keep expo's default service so existing credentials stay readable.
  return generation <= 0 ? undefined : `${SERVICE_PREFIX}${generation}`
}

function optionsForGeneration(generation: number): SecureStore.SecureStoreOptions {
  const keychainService = serviceForGeneration(generation)
  return keychainService ? { ...BASE_OPTIONS, keychainService } : BASE_OPTIONS
}

function serviceCandidatesForGeneration(generation: number): (string | undefined)[] {
  if (generation <= 0) {
    return [undefined]
  }
  return [`${SERVICE_PREFIX}${generation}`, `${LEGACY_SERVICE_PREFIX}${generation}`]
}

function optionsForService(service: string | undefined): SecureStore.SecureStoreOptions {
  return service ? { ...BASE_OPTIONS, keychainService: service } : BASE_OPTIONS
}

function legacyKeyFor(key: string): string | null {
  return key.startsWith(TAVRO_KEY_PREFIX)
    ? `${LEGACY_KEY_PREFIX}${key.slice(TAVRO_KEY_PREFIX.length)}`
    : null
}

function keyCandidatesFor(key: string): string[] {
  const legacyKey = legacyKeyFor(key)
  return legacyKey ? [key, legacyKey] : [key]
}

type LoadedGeneration =
  | { generation: number; pending: boolean; reliable: true }
  | { generation: 0; pending: false; reliable: false; error: unknown }

type GenerationState = { generation: number; pending: boolean }
type PresenceChange = { storageKey: string; previousRaw: string | null }

let cachedGeneration: GenerationState | null = null
let keychainMutation: Promise<void> = Promise.resolve()

function parseGeneration(raw: string | null): LoadedGeneration {
  if (raw === null) {
    return { generation: 0, pending: false, reliable: true }
  }
  const pending = raw.endsWith(':pending')
  const generationRaw = pending ? raw.slice(0, -':pending'.length) : raw
  const parsed = Number(generationRaw)
  if (
    !Number.isInteger(parsed) ||
    parsed < 0 ||
    parsed > MAX_GENERATION ||
    (pending && parsed === 0) ||
    String(parsed) !== generationRaw
  ) {
    return {
      generation: 0,
      pending: false,
      reliable: false,
      error: new Error('pairing keychain generation record is invalid')
    }
  }
  return { generation: parsed, pending, reliable: true }
}

function parsePresenceGeneration(raw: string | null): number | null {
  if (raw === null) {
    return null
  }
  const parsed = Number(raw)
  if (
    !Number.isInteger(parsed) ||
    parsed < 0 ||
    parsed > MAX_GENERATION ||
    String(parsed) !== raw
  ) {
    throw new Error('pairing keychain presence record is invalid')
  }
  return parsed
}

function presenceStorageKey(key: string): string {
  return `${PRESENCE_STORAGE_PREFIX}${key}`
}

async function loadPresenceGeneration(key: string): Promise<number | null> {
  if (Platform.OS !== 'android') {
    return null
  }
  const current = await AsyncStorage.getItem(presenceStorageKey(key))
  if (current !== null) {
    return parsePresenceGeneration(current)
  }
  const legacyKey = legacyKeyFor(key)
  return legacyKey === null
    ? null
    : parsePresenceGeneration(await AsyncStorage.getItem(presenceStorageKey(legacyKey)))
}

async function loadGeneration(): Promise<LoadedGeneration> {
  if (cachedGeneration !== null) {
    return { ...cachedGeneration, reliable: true }
  }
  try {
    const loaded = parseGeneration(await AsyncStorage.getItem(GENERATION_STORAGE_KEY))
    if (loaded.reliable) {
      cachedGeneration = { generation: loaded.generation, pending: loaded.pending }
    }
    return loaded
  } catch (error) {
    // Why: don't cache or rotate from a guess; a later read may recover the durable pointer.
    return { generation: 0, pending: false, reliable: false, error }
  }
}

// Why: reads only walk back from the recorded generation, so persist before writing under it.
async function commitGeneration(generation: number, pending: boolean): Promise<void> {
  const raw = pending ? `${generation}:pending` : String(generation)
  await AsyncStorage.setItem(GENERATION_STORAGE_KEY, raw)
  cachedGeneration = { generation, pending }
}

function enqueueKeychainMutation(operation: () => Promise<void>): Promise<void> {
  const mutation = keychainMutation.then(operation)
  keychainMutation = mutation.catch(() => {})
  return mutation
}

async function preparePresenceWrite(
  key: string,
  generation: number
): Promise<PresenceChange | null> {
  if (Platform.OS !== 'android') {
    return null
  }
  // Why: Expo Android returns null for both absent and undecryptable entries.
  const storageKey = presenceStorageKey(key)
  const previousRaw = await AsyncStorage.getItem(storageKey)
  parsePresenceGeneration(previousRaw)
  await AsyncStorage.setItem(storageKey, String(generation))
  return { storageKey, previousRaw }
}

async function restorePresence(change: PresenceChange | null): Promise<void> {
  if (!change) {
    return
  }
  if (change.previousRaw === null) {
    await AsyncStorage.removeItem(change.storageKey)
    return
  }
  await AsyncStorage.setItem(change.storageKey, change.previousRaw)
}

async function setItemAtGeneration(key: string, value: string, generation: number): Promise<void> {
  const presenceChange = await preparePresenceWrite(key, generation)
  try {
    await SecureStore.setItemAsync(key, value, optionsForGeneration(generation))
  } catch (error) {
    // Why: a failed rollback leaves reads fail-closed at the attempted generation.
    await restorePresence(presenceChange).catch(() => {})
    throw error
  }
}

export async function readPairingKeychainItem(key: string): Promise<string | null> {
  return enqueueKeychainMutation(async () => {
    const presenceGeneration = await loadPresenceGeneration(key)
    if (presenceGeneration !== null) {
      const match = await readAtGeneration(key, presenceGeneration)
      if (match === null) {
        // Android returns null for both absent and undecryptable entries; presence prevents older-secret resurrection.
        return null
      }
      return migrateLegacyKeychainMatch(key, match)
    }
    const loaded = await loadGeneration()
    const firstCandidate = loaded.reliable ? loaded.generation : MAX_GENERATION
    for (let candidate = firstCandidate; candidate >= 0; candidate -= 1) {
      const match = await readAtGeneration(key, candidate)
      if (match !== null) {
        return migrateLegacyKeychainMatch(key, match)
      }
    }
    return null
  })
}

type KeychainMatch = { value: string; key: string; service: string | undefined; generation: number }

async function readAtGeneration(key: string, generation: number): Promise<KeychainMatch | null> {
  for (const candidateKey of keyCandidatesFor(key)) {
    for (const service of serviceCandidatesForGeneration(generation)) {
      const value = await SecureStore.getItemAsync(candidateKey, optionsForService(service))
      if (value !== null) {
        return { value, key: candidateKey, service, generation }
      }
    }
  }
  return null
}

async function migrateLegacyKeychainMatch(key: string, match: KeychainMatch): Promise<string> {
  const legacyService =
    match.generation > 0 && match.service === `${LEGACY_SERVICE_PREFIX}${match.generation}`
  if (match.key === key && !legacyService) {
    return match.value
  }

  await writePairingKeychainItemImpl(key, match.value)
  const generation = cachedGeneration?.generation ?? match.generation
  const copied = await SecureStore.getItemAsync(key, optionsForGeneration(generation))
  if (copied !== match.value) {
    throw new Error('pairing keychain migration could not verify the Tavro item')
  }
  await deleteLegacyKeychainEntries(key)
  const legacyKey = legacyKeyFor(key)
  if (legacyKey !== null) {
    await AsyncStorage.removeItem(presenceStorageKey(legacyKey))
  }
  return match.value
}

async function deleteLegacyKeychainEntries(key: string): Promise<void> {
  const legacyKey = legacyKeyFor(key)
  let firstError: unknown
  for (let generation = 0; generation <= MAX_GENERATION; generation += 1) {
    const services = serviceCandidatesForGeneration(generation)
    for (const service of services) {
      const options = optionsForService(service)
      if (legacyKey !== null) {
        await SecureStore.deleteItemAsync(legacyKey, options).catch((error) => {
          firstError ??= error
        })
      }
      if (generation > 0 && service === `${LEGACY_SERVICE_PREFIX}${generation}`) {
        await SecureStore.deleteItemAsync(key, options).catch((error) => {
          firstError ??= error
        })
      }
    }
  }
  if (firstError !== undefined) {
    throw firstError
  }
}

async function writePairingKeychainItemImpl(key: string, value: string): Promise<void> {
  const loaded = await loadGeneration()
  if (!loaded.reliable) {
    throw loaded.error
  }
  const generation = loaded.generation
  let firstError: unknown
  try {
    await setItemAtGeneration(key, value, generation)
    if (loaded.pending) {
      await commitGeneration(generation, false)
    }
    return
  } catch (error) {
    firstError = error
  }

  // Why: retry an unconfirmed alias instead of exhausting generations on a device-wide failure.
  if (loaded.pending || !isAndroidEncryptionFailure(firstError)) {
    throw firstError
  }
  const rotated = generation + 1
  if (rotated > MAX_GENERATION) {
    throw firstError
  }
  try {
    await commitGeneration(rotated, true)
  } catch {
    throw firstError
  }
  try {
    await setItemAtGeneration(key, value, rotated)
    await commitGeneration(rotated, false)
  } catch {
    throw firstError
  }
}

function isAndroidEncryptionFailure(error: unknown): boolean {
  if (Platform.OS !== 'android' || !error || typeof error !== 'object') {
    return false
  }
  const message = 'message' in error ? error.message : null
  return typeof message === 'string' && message.includes('Could not encrypt the value for key')
}

export function writePairingKeychainItem(key: string, value: string): Promise<void> {
  return enqueueKeychainMutation(() => writePairingKeychainItemImpl(key, value))
}

async function deletePairingKeychainItemImpl(key: string): Promise<void> {
  const loaded = await loadGeneration()
  const firstCandidate = loaded.reliable ? loaded.generation : MAX_GENERATION
  let firstError: unknown
  for (const candidateKey of keyCandidatesFor(key)) {
    for (let candidate = firstCandidate; candidate >= 0; candidate -= 1) {
      for (const service of serviceCandidatesForGeneration(candidate)) {
        try {
          await SecureStore.deleteItemAsync(candidateKey, optionsForService(service))
        } catch (error) {
          firstError ??= error
        }
      }
    }
  }
  if (firstError !== undefined) {
    throw firstError
  }
  if (Platform.OS === 'android') {
    await AsyncStorage.removeItem(presenceStorageKey(key))
    const legacyKey = legacyKeyFor(key)
    if (legacyKey !== null) {
      await AsyncStorage.removeItem(presenceStorageKey(legacyKey))
    }
  }
}

export function deletePairingKeychainItem(key: string): Promise<void> {
  return enqueueKeychainMutation(() => deletePairingKeychainItemImpl(key))
}
