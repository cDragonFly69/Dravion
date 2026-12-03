export const CODEX_OAUTH_LOGIN_API_ENV_KEYS = [
  'OPENAI_API_KEY',
  'OPENAI_BASE_URL',
  'CODEX_API_KEY'
] as const

/** Login overrides are process-local; shared API configuration remains available to chats. */
export function buildCodexOAuthLoginArgs(deviceAuth = false): string[] {
  return [
    '-c',
    'model_provider="openai"',
    '-c',
    'forced_login_method="chatgpt"',
    '-c',
    'cli_auth_credentials_store="file"',
    'login',
    ...(deviceAuth ? ['--device-auth'] : [])
  ]
}

export function codexOAuthLoginEnvironment(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const apiKeys = new Set<string>(CODEX_OAUTH_LOGIN_API_ENV_KEYS)
  return Object.fromEntries(
    Object.entries(env).filter(([name]) => !apiKeys.has(name.toUpperCase()))
  )
}
