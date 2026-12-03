import type { CcSwitchRouteBinding } from '../../shared/cc-switch/cc-switch-types'
import { auditClaudeLaunchSettings } from '../network/managed/claude-network-environment'
import { resolveBoundCcSwitchCliRoute } from './cc-switch-session-route'
import { CC_SWITCH_CLAUDE_MODEL_ENV } from './cc-switch-settings'

const CLAUDE_ROUTE_ENV = new Set([
  'ANTHROPIC_API_KEY',
  'ANTHROPIC_AUTH_TOKEN',
  'ANTHROPIC_BASE_URL',
  'ANTHROPIC_CUSTOM_HEADERS',
  ...CC_SWITCH_CLAUDE_MODEL_ENV,
  'CLAUDE_CONFIG_DIR',
  'CLAUDE_CODE_OAUTH_TOKEN',
  'CLAUDE_CODE_OAUTH_TOKEN_FILE_DESCRIPTOR',
  'CLAUDE_CODE_API_KEY_FILE_DESCRIPTOR',
  'CLAUDE_CODE_USE_BEDROCK',
  'CLAUDE_CODE_USE_VERTEX',
  'CLAUDE_CODE_USE_FOUNDRY',
  'AWS_BEARER_TOKEN_BEDROCK',
  'CLAUDE_CODE_EFFORT_LEVEL'
])

export function withCcSwitchClaudeLaunch(
  env: Record<string, string>,
  binding: CcSwitchRouteBinding,
  launch: Parameters<typeof auditClaudeLaunchSettings>[1]
): Record<string, string> {
  const provider = resolveBoundCcSwitchCliRoute(binding)
  if (provider.app !== 'claude') {
    throw new Error('The selected provider belongs to another CLI.')
  }
  auditClaudeLaunchSettings(env, launch, (settings, configuredEnv) => {
    if (
      settings.apiKeyHelper ||
      settings.forceLoginMethod ||
      Object.keys(configuredEnv).some((key) => CLAUDE_ROUTE_ENV.has(key.toUpperCase()))
    ) {
      throw new Error(
        'Claude settings override this API route or its model. Review the settings before launching with CC Switch.'
      )
    }
  })
  const clean = Object.fromEntries(
    Object.entries(env).filter(
      ([key]) =>
        key.toUpperCase() === 'CLAUDE_CONFIG_DIR' || !CLAUDE_ROUTE_ENV.has(key.toUpperCase())
    )
  )
  if (provider.authentication === 'official') {
    return {
      ...clean,
      ...provider.claudeModelEnvironment,
      ANTHROPIC_MODEL: provider.model,
      ...(binding.route.effort ? { CLAUDE_CODE_EFFORT_LEVEL: binding.route.effort } : {})
    }
  }
  return {
    ...clean,
    ...provider.claudeModelEnvironment,
    ANTHROPIC_BASE_URL: provider.baseURL,
    ANTHROPIC_MODEL: provider.model,
    [provider.bearer ? 'ANTHROPIC_AUTH_TOKEN' : 'ANTHROPIC_API_KEY']: provider.key,
    ...(binding.route.effort ? { CLAUDE_CODE_EFFORT_LEVEL: binding.route.effort } : {})
  }
}
