import type { UsageCostDetails } from './usage-cost-details'
import type { UsageHourlyPoint, UsageTimeWindow } from './usage-hourly-types'
export type ClaudeUsageScope = 'tavro' | 'all'
export type ClaudeUsageRange = '24h' | '7d' | '30d' | '90d' | 'all'
export type ClaudeUsageBreakdownKind = 'model' | 'project'

export type ClaudeUsageScanState = {
  enabled: boolean
  isScanning: boolean
  lastScanStartedAt: number | null
  lastScanCompletedAt: number | null
  lastScanError: string | null
  hasAnyClaudeData: boolean
}

export type ClaudeUsageSummary = {
  costDetails?: UsageCostDetails
  scope: ClaudeUsageScope
  range: ClaudeUsageRange
  sessions: number
  turns: number
  zeroCacheReadTurns: number
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  cacheReuseRate: number | null
  estimatedCostUsd: number | null
  /** Some tokens have no known model price and are absent from the estimated cost subtotal. */
  hasUnpricedModels: boolean
  topModel: string | null
  topProject: string | null
  hasAnyClaudeData: boolean
}

export type ClaudeUsageDailyPoint = {
  day: string
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  estimatedCostUsd?: number | null
  hasUnpricedUsage?: boolean
}

export type ClaudeUsageBreakdownRow = {
  daily?: ClaudeUsageDailyPoint[]
  hourly?: UsageHourlyPoint<ClaudeUsageDailyPoint>[]
  costDetails?: UsageCostDetails
  key: string
  label: string
  sessions: number
  turns: number
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  estimatedCostUsd: number | null
}

export type ClaudeUsageSessionRow = {
  sessionId: string
  lastActiveAt: string
  durationMinutes: number
  projectLabel: string
  branch: string | null
  model: string | null
  turns: number
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
}

export type ClaudeUsageSnapshot = {
  window?: UsageTimeWindow
  hourly?: UsageHourlyPoint<ClaudeUsageDailyPoint>[]
  scanState: ClaudeUsageScanState
  summary: ClaudeUsageSummary
  daily: ClaudeUsageDailyPoint[]
  modelBreakdown: ClaudeUsageBreakdownRow[]
  projectBreakdown: ClaudeUsageBreakdownRow[]
  recentSessions: ClaudeUsageSessionRow[]
}
