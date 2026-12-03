// Ported from pingdotgg/t3code@34846ca8d66b90e6da7323c447e24c2631e50cf9
// apps/web/src/components/settings/providerStatus.ts (MIT, Copyright 2026 T3 Tools Inc.)
import type { Translate } from '@/i18n/use-translate'
import type {
  ProviderRateLimits,
  RateLimitState
} from '../../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import type { AccountProviderId } from '../account-provider-preferences'

export const T3_PROVIDER_STATUS_STYLES = {
  disabled: {
    dot: 'bg-muted-foreground/50'
  },
  error: {
    dot: 'bg-destructive'
  },
  neutral: {
    dot: 'bg-muted-foreground'
  },
  ready: {
    dot: 'bg-emerald-500 dark:bg-emerald-400'
  },
  warning: {
    dot: 'bg-amber-500 dark:bg-amber-400'
  }
} as const

export type T3ProviderStatusKey = keyof typeof T3_PROVIDER_STATUS_STYLES

export type T3ProviderStatusSummary = {
  readonly key: T3ProviderStatusKey
  readonly headline: string
  readonly detail?: string
  readonly badge?: string
}

export type ResolveAccountProviderStatusInput = {
  readonly id: AccountProviderId
  readonly detectedAgentIds: readonly string[] | null
  readonly rateLimits: RateLimitState | null
  readonly managedAccountCount?: number
  readonly needsSignIn?: boolean
  readonly authWarning?: string | null
  readonly t: Translate
}

function limitsForProvider(
  id: AccountProviderId,
  rateLimits: RateLimitState | null
): ProviderRateLimits | null {
  if (!rateLimits) {
    return null
  }
  switch (id) {
    case 'claude':
      return rateLimits.claude
    case 'codex':
      return rateLimits.codex
    case 'antigravity':
      return rateLimits.antigravity ?? null
    case 'opencode-go':
      return rateLimits.opencodeGo ?? null
    case 'minimax':
      return rateLimits.minimax ?? null
    case 'grok':
      return rateLimits.grok ?? null
    case 'cursor':
      return rateLimits.cursor ?? null
    case 'zcode':
      return rateLimits.zcode ?? null
    case 'opencode':
    case 'devin':
      return null
  }
}

function configuredFlagForProvider(
  id: AccountProviderId,
  rateLimits: RateLimitState | null
): boolean {
  if (!rateLimits) {
    return false
  }
  switch (id) {
    case 'antigravity':
      return rateLimits.antigravityAuthConfigured === true
    case 'opencode-go':
      return rateLimits.opencodeGoApiKeyConfigured === true
    case 'minimax':
      return (
        rateLimits.minimaxCookieConfigured === true || rateLimits.minimaxApiKeyConfigured === true
      )
    case 'grok':
      return rateLimits.grokAuthConfigured === true
    case 'cursor':
      return rateLimits.cursorAuthConfigured === true
    case 'zcode':
      return rateLimits.zcodePlanApiKeyConfigured === true
    default:
      return false
  }
}

function cliDetectedForProvider(
  id: AccountProviderId,
  detectedAgentIds: readonly string[] | null
): boolean | null {
  if (detectedAgentIds === null) {
    return null
  }
  switch (id) {
    case 'claude':
    case 'codex':
    case 'opencode':
    case 'grok':
    case 'cursor':
      return detectedAgentIds.includes(id)
    case 'devin':
      return detectedAgentIds.includes('devin')
    default:
      return null
  }
}

export function resolveAccountProviderStatus({
  id,
  detectedAgentIds,
  rateLimits,
  managedAccountCount = 0,
  needsSignIn = false,
  authWarning = null,
  t
}: ResolveAccountProviderStatusInput): T3ProviderStatusSummary {
  const limits = limitsForProvider(id, rateLimits)
  const configured = configuredFlagForProvider(id, rateLimits)
  const cliInstalled = cliDetectedForProvider(id, detectedAgentIds)
  const planBadge = limits?.planType ?? undefined

  if (needsSignIn || authWarning) {
    return {
      key: 'warning',
      headline: t('t3Providers.statusSignIn', 'Sign in required'),
      detail: authWarning ?? undefined,
      badge: planBadge
    }
  }

  if (limits?.status === 'ok') {
    const detail =
      managedAccountCount > 0
        ? t('t3Providers.statusManagedCount', '{{count}} accounts', { count: managedAccountCount })
        : undefined
    return {
      key: 'ready',
      headline: t('t3Providers.statusReady', 'Ready'),
      detail,
      badge: planBadge
    }
  }

  if (limits?.status === 'fetching') {
    return {
      key: 'neutral',
      headline: t('t3Providers.statusChecking', 'Checking…'),
      badge: planBadge
    }
  }

  if (limits?.status === 'error') {
    const looksSignedOut = /sign in|auth|login|credential|token|unauthenticated/i.test(
      limits.error ?? ''
    )
    return {
      key: looksSignedOut ? 'warning' : 'error',
      headline: looksSignedOut
        ? t('t3Providers.statusSignIn', 'Sign in required')
        : t('t3Providers.statusUnavailable', 'Unavailable'),
      detail: limits.error ?? undefined,
      badge: planBadge
    }
  }

  if (configured || managedAccountCount > 0) {
    return {
      key: 'ready',
      headline: t('t3Providers.statusConfigured', 'Configured'),
      detail:
        managedAccountCount > 0
          ? t('t3Providers.statusManagedCount', '{{count}} accounts', {
              count: managedAccountCount
            })
          : undefined,
      badge: planBadge
    }
  }

  if (cliInstalled === true) {
    return {
      key: 'ready',
      headline: t('t3Providers.statusCliDetected', 'CLI detected'),
      badge: planBadge
    }
  }

  if (cliInstalled === false) {
    return {
      key: 'disabled',
      headline: t('t3Providers.statusNotInstalled', 'Not installed')
    }
  }

  return {
    key: 'neutral',
    headline: t('t3Providers.statusNotConfigured', 'Not configured')
  }
}
