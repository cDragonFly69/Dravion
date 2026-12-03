import { describe, expect, it } from 'vitest'
import type { UsageOverviewInput } from './usage-overview-types'
import { buildUsageOverview, filterUsageOverview } from './usage-overview-model'

describe('usage overview provider filtering', () => {
  it('keeps daily tokens, price totals, and cached-input accounting inside the selected provider', () => {
    const input: UsageOverviewInput = {
      claude: {
        scanState: {
          enabled: true,
          isScanning: false,
          lastScanStartedAt: null,
          lastScanCompletedAt: 1,
          lastScanError: null,
          hasAnyClaudeData: true
        },
        summary: {
          scope: 'tavro',
          range: '30d',
          sessions: 2,
          turns: 4,
          zeroCacheReadTurns: 0,
          inputTokens: 100,
          outputTokens: 25,
          cacheReadTokens: 50,
          cacheWriteTokens: 10,
          cacheReuseRate: 0.5,
          estimatedCostUsd: 2,
          hasUnpricedModels: false,
          topModel: 'claude-sonnet-4-5',
          topProject: null,
          hasAnyClaudeData: true
        },
        daily: [
          {
            day: '2026-12-01',
            inputTokens: 100,
            outputTokens: 25,
            cacheReadTokens: 50,
            cacheWriteTokens: 10
          }
        ]
      },
      codex: {
        scanState: {
          enabled: true,
          isScanning: false,
          lastScanStartedAt: null,
          lastScanCompletedAt: 1,
          lastScanError: null,
          hasAnyCodexData: true
        },
        summary: {
          scope: 'tavro',
          range: '30d',
          sessions: 3,
          events: 8,
          inputTokens: 100,
          cachedInputTokens: 25,
          outputTokens: 40,
          reasoningOutputTokens: 10,
          totalTokens: 140,
          estimatedCostUsd: 3,
          hasUnpricedModels: false,
          topModel: 'gpt-5.1-codex',
          topProject: null,
          hasAnyCodexData: true
        },
        daily: [
          {
            day: '2026-12-01',
            estimatedCostUsd: 3,
            hasUnpricedUsage: false,
            inputTokens: 100,
            cachedInputTokens: 25,
            outputTokens: 40,
            reasoningOutputTokens: 10,
            totalTokens: 140
          }
        ]
      },
      opencode: { scanState: null, summary: null, daily: [] },
      muse: { scanState: null, summary: null, daily: [] }
    }
    const combined = buildUsageOverview(input)
    const codexOnly = filterUsageOverview(combined, 'codex')

    expect(combined.totalTokens).toBe(325)
    expect(codexOnly.totalTokens).toBe(140)
    expect(codexOnly.estimatedCostUsd).toBe(3)
    expect(codexOnly.newInputTokens).toBe(75)
    expect(codexOnly.cacheTokens).toBe(25)
    expect(combined.daily[0]).toMatchObject({ totalTokens: 325, costUsd: 3, partialCost: true })
    expect(codexOnly.daily[0]).toEqual({
      day: '2026-12-01',
      totalTokens: 140,
      costUsd: 3,
      partialCost: false,
      byProvider: new Map([['codex', { totalTokens: 140, costUsd: 3, partialCost: false }]])
    })
    expect(filterUsageOverview(combined, 'claude').daily[0]).toMatchObject({
      costUsd: null,
      partialCost: true
    })
  })
})
