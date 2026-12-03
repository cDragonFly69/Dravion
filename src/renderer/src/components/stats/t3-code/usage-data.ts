import type { UsageProviderId } from '../usage-overview-types'

export type TokenBreakdown = {
  readonly uncachedInputTokens: number
  readonly cachedInputTokens: number
  readonly cacheCreationTokens: number
  readonly outputTokens: number
}

export function inputTokenBreakdown(row: {
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  cacheWriteInputTokens?: number
}): TokenBreakdown {
  return {
    uncachedInputTokens: Math.max(0, row.inputTokens - row.cachedInputTokens),
    cachedInputTokens: row.cachedInputTokens - (row.cacheWriteInputTokens ?? 0),
    cacheCreationTokens: row.cacheWriteInputTokens ?? 0,
    outputTokens: row.outputTokens
  }
}

export type UsageAmounts = {
  readonly totalTokens: number
  readonly costUsd: number | null
  readonly partialCost: boolean
}

export type DailyTotals = {
  readonly day: string
  readonly byProvider: ReadonlyMap<UsageProviderId, UsageAmounts>
} & UsageAmounts

export function dailyTotals(
  day: string,
  byProvider: ReadonlyMap<UsageProviderId, UsageAmounts>
): DailyTotals {
  let totalTokens = 0
  let costUsd: number | null = null
  let partialCost = false
  for (const entry of byProvider.values()) {
    totalTokens += entry.totalTokens
    if (entry.costUsd !== null) {
      costUsd = (costUsd ?? 0) + entry.costUsd
    }
    partialCost ||= entry.partialCost
  }
  return {
    day,
    byProvider,
    totalTokens,
    costUsd: totalTokens === 0 ? (costUsd ?? 0) : costUsd,
    partialCost
  }
}
