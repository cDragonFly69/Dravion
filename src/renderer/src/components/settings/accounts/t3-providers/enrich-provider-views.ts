import type { Translate } from '@/i18n/use-translate'
import type { RateLimitState } from '../../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import type { AccountProviderView } from '../AccountProviderSwitcher'
import type { T3AgentProviderItem } from './T3AgentProvidersPanel'
import { resolveAccountProviderStatus } from './provider-status'

export function enrichAccountProvidersWithStatus({
  providers,
  detectedAgentIds,
  rateLimits,
  claudeAccountCount,
  codexAccountCount,
  systemCodexNeedsSignIn,
  activeCodexAuthWarning,
  t
}: {
  readonly providers: readonly AccountProviderView[]
  readonly detectedAgentIds: readonly string[] | null
  readonly rateLimits: RateLimitState | null
  readonly claudeAccountCount: number
  readonly codexAccountCount: number
  readonly systemCodexNeedsSignIn: boolean
  readonly activeCodexAuthWarning: string | null
  readonly t: Translate
}): T3AgentProviderItem[] {
  return providers.map((provider) => ({
    ...provider,
    status: resolveAccountProviderStatus({
      id: provider.id,
      detectedAgentIds,
      rateLimits,
      managedAccountCount:
        provider.id === 'claude'
          ? claudeAccountCount
          : provider.id === 'codex'
            ? codexAccountCount
            : 0,
      needsSignIn: provider.id === 'codex' ? systemCodexNeedsSignIn : false,
      authWarning: provider.id === 'codex' ? activeCodexAuthWarning : null,
      t
    })
  }))
}
