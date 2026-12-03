export const AGENT_ENVIRONMENT_AGENTS = ['claude', 'codex', 'gemini'] as const
export type AgentEnvironmentAgent = (typeof AGENT_ENVIRONMENT_AGENTS)[number]

export const AGENT_ENVIRONMENT_CAPABILITY = 'agent.environment.v1' as const

export type SystemPreferenceKey = 'timezone' | 'locale' | 'languages'
export type SystemPreferenceValue = string | string[] | null
export type SystemEnvironmentPreferences = {
  timezone: string | null
  locale: string | null
  languages: string[] | null
}

export type SystemEnvironmentSnapshot = {
  platform: string
  configurable: boolean
  preferences: SystemEnvironmentPreferences
  effectiveLocale: string | null
  effectiveLanguages: string[]
  locationServices: 'enabled' | 'disabled' | 'unavailable'
}

export type SystemEnvironmentChange = {
  key: SystemPreferenceKey
  before: SystemPreferenceValue
  after: SystemPreferenceValue
}

export type SystemEnvironmentRestore = {
  id: string
  agent: AgentEnvironmentAgent
  createdAt: number
  phase: 'prepared' | 'applied' | 'restoring'
  changes: SystemEnvironmentChange[]
  conflicts: SystemPreferenceKey[]
}

export type AgentEnvironmentCheck = {
  id: 'egress' | 'location' | 'timezone' | 'region' | 'language' | 'connectivity'
  status: 'ok' | 'warning' | 'unavailable'
  actual: string | null
  expected?: string
  detail?: string
}

export type AgentEnvironmentReport = {
  id: string
  agent: AgentEnvironmentAgent
  checkedAt: number
  platform: string
  configurable: boolean
  route: { kind: 'direct' | 'proxy' | 'unresolved'; endpoint?: string }
  checks: AgentEnvironmentCheck[]
  changes: SystemEnvironmentChange[]
}

export type AgentEnvironmentStatus = {
  report: AgentEnvironmentReport | null
  restore: SystemEnvironmentRestore | null
  reportError?: string
}
