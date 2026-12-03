import { describe, expect, it } from 'vitest'
import type { Translate } from '@/i18n/use-translate'
import type { RateLimitState } from '../../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { resolveAccountProviderStatus } from './provider-status'

const t = ((_key: string, fallback?: string, vars?: Record<string, unknown>) => {
  let result = fallback ?? _key
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      result = result.replace(`{{${k}}}`, String(v))
    }
  }
  return result
}) as unknown as Translate

const emptyRateLimits = {
  claude: null,
  codex: null,
  antigravity: null,
  opencodeGo: null,
  kimi: null,
  minimax: null,
  grok: null,
  cursor: null,
  zcode: null,
  muse: null
} as unknown as RateLimitState

describe('t3-providers provider-status', () => {
  it('classifies authenticated ok rate limits as ready with plan badge', () => {
    const limits = {
      ...emptyRateLimits,
      codex: {
        provider: 'codex',
        status: 'ok',
        planType: 'Plus',
        session: null,
        weekly: null
      }
    } as unknown as RateLimitState

    const status = resolveAccountProviderStatus({
      id: 'codex',
      detectedAgentIds: ['codex'],
      rateLimits: limits,
      managedAccountCount: 2,
      t
    })
    expect(status.key).toBe('ready')
    expect(status.badge).toBe('Plus')
    expect(status.detail).toBe('2 accounts')
  })

  it('classifies missing sign-in as warning', () => {
    const status = resolveAccountProviderStatus({
      id: 'codex',
      detectedAgentIds: ['codex'],
      rateLimits: emptyRateLimits,
      needsSignIn: true,
      t
    })
    expect(status.key).toBe('warning')
    expect(status.headline).toBe('Sign in required')
  })

  it('classifies missing CLI with no accounts as disabled', () => {
    const status = resolveAccountProviderStatus({
      id: 'claude',
      detectedAgentIds: ['codex'],
      rateLimits: emptyRateLimits,
      t
    })
    expect(status.key).toBe('disabled')
    expect(status.headline).toBe('Not installed')
  })
})
