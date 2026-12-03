import {
  AGENT_ENVIRONMENT_AGENTS,
  type AgentEnvironmentAgent,
  type SystemEnvironmentChange,
  type SystemEnvironmentRestore,
  type SystemEnvironmentSnapshot,
  type SystemPreferenceKey,
  type SystemPreferenceValue
} from '../../shared/agent-environment/agent-environment-types'

export const SYSTEM_ENVIRONMENT_MAX_BYTES = 16 * 1024
const PREFERENCE_KEYS = ['timezone', 'locale', 'languages'] as const
const MAX_LANGUAGES = 16
const MAX_PREFERENCE_LENGTH = 256
const RESTORE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

export function isSystemEnvironmentRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key))
}

function isPreferenceKey(value: unknown): value is SystemPreferenceKey {
  return PREFERENCE_KEYS.some((key) => key === value)
}

function isPreferenceString(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= MAX_PREFERENCE_LENGTH &&
    [...value].every(
      (character) => character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127
    )
  )
}

function isLanguages(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_LANGUAGES &&
    value.every((item: unknown) => isPreferenceString(item))
  )
}

export function equalSystemPreference(
  left: SystemPreferenceValue,
  right: SystemPreferenceValue
): boolean {
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((item, index) => item === right[index])
  }
  return left === right
}

export function validateSystemPreference(
  key: SystemPreferenceKey,
  value: unknown
): asserts value is SystemPreferenceValue {
  if (!isPreferenceKey(key)) {
    throw new Error('Invalid system preference field')
  }
  if (key !== 'timezone' && value === null) {
    return
  }
  if (key === 'languages') {
    if (isLanguages(value) && value.every((item) => /^[A-Za-z][A-Za-z0-9_-]*$/.test(item))) {
      return
    }
    throw new Error('Invalid system languages')
  }
  if (!isPreferenceString(value)) {
    throw new Error(`Invalid system ${key}`)
  }
  if (key === 'locale') {
    if (/^[A-Za-z][A-Za-z0-9_@=;,.-]*$/.test(value)) {
      return
    }
    throw new Error('Invalid system locale')
  }
  if (!/^[A-Za-z][A-Za-z0-9_+\-/]*$/.test(value)) {
    throw new Error('Invalid system timezone')
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value })
  } catch {
    throw new Error('Invalid system timezone')
  }
}

export function parseSystemEnvironmentChanges(value: unknown): SystemEnvironmentChange[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > PREFERENCE_KEYS.length) {
    throw new Error('Invalid system environment changes')
  }
  const seen = new Set<SystemPreferenceKey>()
  return value.map((item: unknown) => {
    if (
      !isSystemEnvironmentRecord(item) ||
      !hasKeys(item, ['key', 'before', 'after']) ||
      !isPreferenceKey(item.key) ||
      seen.has(item.key)
    ) {
      throw new Error('Invalid system environment changes')
    }
    validateSystemPreference(item.key, item.before)
    validateSystemPreference(item.key, item.after)
    if (equalSystemPreference(item.before, item.after)) {
      throw new Error('System environment changes must change a value')
    }
    seen.add(item.key)
    return {
      key: item.key,
      before: Array.isArray(item.before) ? [...item.before] : item.before,
      after: Array.isArray(item.after) ? [...item.after] : item.after
    }
  })
}

export function validateSystemEnvironmentAgent(
  value: unknown
): asserts value is AgentEnvironmentAgent {
  if (!AGENT_ENVIRONMENT_AGENTS.some((agent) => agent === value)) {
    throw new Error('Invalid environment agent')
  }
}

export function validateSystemEnvironmentRestoreId(value: unknown): asserts value is string {
  if (typeof value !== 'string' || !RESTORE_ID.test(value)) {
    throw new Error('Invalid system environment restore identifier')
  }
}

export function parseSystemEnvironmentRestore(value: unknown): SystemEnvironmentRestore {
  if (
    !isSystemEnvironmentRecord(value) ||
    !hasKeys(value, ['id', 'agent', 'createdAt', 'phase', 'changes', 'conflicts']) ||
    typeof value.createdAt !== 'number' ||
    !Number.isSafeInteger(value.createdAt) ||
    value.createdAt < 0 ||
    (value.phase !== 'prepared' && value.phase !== 'applied' && value.phase !== 'restoring') ||
    !Array.isArray(value.conflicts) ||
    value.conflicts.length > PREFERENCE_KEYS.length
  ) {
    throw new Error('Invalid system environment restore record')
  }
  validateSystemEnvironmentRestoreId(value.id)
  validateSystemEnvironmentAgent(value.agent)
  const changes = parseSystemEnvironmentChanges(value.changes)
  const conflicts = value.conflicts.map((key: unknown) => {
    if (!isPreferenceKey(key) || !changes.some((change) => change.key === key)) {
      throw new Error('Invalid system environment restore conflicts')
    }
    return key
  })
  if (new Set(conflicts).size !== conflicts.length) {
    throw new Error('Invalid system environment restore conflicts')
  }
  return {
    id: value.id,
    agent: value.agent,
    createdAt: value.createdAt,
    phase: value.phase,
    changes,
    conflicts
  }
}

export function parseSystemEnvironmentSnapshot(value: unknown): SystemEnvironmentSnapshot {
  if (
    !isSystemEnvironmentRecord(value) ||
    !isPreferenceString(value.platform) ||
    typeof value.configurable !== 'boolean' ||
    !isSystemEnvironmentRecord(value.preferences) ||
    !hasKeys(value.preferences, PREFERENCE_KEYS) ||
    !(value.preferences.timezone === null || isPreferenceString(value.preferences.timezone)) ||
    !(value.preferences.locale === null || isPreferenceString(value.preferences.locale)) ||
    !(value.preferences.languages === null || isLanguages(value.preferences.languages)) ||
    !(value.effectiveLocale === null || isPreferenceString(value.effectiveLocale)) ||
    !isLanguages(value.effectiveLanguages) ||
    (value.locationServices !== 'enabled' &&
      value.locationServices !== 'disabled' &&
      value.locationServices !== 'unavailable')
  ) {
    throw new Error('Could not read valid system environment preferences')
  }
  return {
    platform: value.platform,
    configurable: value.configurable,
    preferences: {
      timezone: value.preferences.timezone,
      locale: value.preferences.locale,
      languages: value.preferences.languages === null ? null : [...value.preferences.languages]
    },
    effectiveLocale: value.effectiveLocale,
    effectiveLanguages: [...value.effectiveLanguages],
    locationServices: value.locationServices
  }
}
