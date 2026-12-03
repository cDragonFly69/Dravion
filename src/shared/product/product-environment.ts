const CURRENT_ENV_PREFIX = 'TAVRO_'
const LEGACY_ENV_PREFIX = 'ORCA_'

/** Read legacy variables as inputs while keeping child environments Tavro-only. */
export function withProductEnvironmentAliases(
  environment: Record<string, string | undefined>
): Record<string, string | undefined> {
  const aliased = Object.fromEntries(
    Object.entries(environment).filter(([key]) => !key.startsWith(LEGACY_ENV_PREFIX))
  )
  for (const [key, value] of Object.entries(environment)) {
    if (value === undefined || !key.startsWith(LEGACY_ENV_PREFIX)) continue
    const currentKey = `${CURRENT_ENV_PREFIX}${key.slice(LEGACY_ENV_PREFIX.length)}`
    if (!aliased[currentKey]) {
      aliased[currentKey] = value
    }
  }
  return aliased
}

export function applyProductEnvironmentAliases(
  environment: Record<string, string | undefined>
): void {
  const aliased = withProductEnvironmentAliases(environment)
  for (const key of Object.keys(environment)) {
    if (key.startsWith(LEGACY_ENV_PREFIX)) delete environment[key]
  }
  Object.assign(environment, aliased)
}
