import type { UsageCostDetails } from './usage-cost-details'
import type { UsageHourlyPoint, UsageTimeWindow } from './usage-hourly-types'
export type CodexUsageScope = 'tavro' | 'all'
export type CodexUsageRange = '24h' | '7d' | '30d' | '90d' | 'all'
export type CodexUsageBreakdownKind = 'model' | 'project'

export type CodexUsageScanState = {
  enabled: boolean
  isScanning: boolean
  lastScanStartedAt: number | null
  lastScanCompletedAt: number | null
  lastScanError: string | null
  hasAnyCodexData: boolean
}

export type CodexUsageSummary = {
  costDetails?: UsageCostDetails
  scope: CodexUsageScope
  range: CodexUsageRange
  sessions: number
  events: number
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
  estimatedCostUsd: number | null
  /** Some tokens have no known model price and are absent from the estimated cost subtotal. */
  hasUnpricedModels: boolean
  topModel: string | null
  topProject: string | null
  hasAnyCodexData: boolean
}

export type CodexUsageDailyPoint = {
  day: string
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
  estimatedCostUsd?: number | null
  hasUnpricedUsage?: boolean
}

export type CodexUsageBreakdownRow = {
  daily?: CodexUsageDailyPoint[]
  hourly?: UsageHourlyPoint<CodexUsageDailyPoint>[]
  costDetails?: UsageCostDetails
  key: string
  label: string
  sessions: number
  events: number
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
  estimatedCostUsd: number | null
  hasInferredPricing: boolean
}

export type CodexUsageSessionRow = {
  sessionId: string
  lastActiveAt: string
  durationMinutes: number
  projectLabel: string
  model: string | null
  events: number
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
  hasInferredPricing: boolean
}

export type CodexUsageSnapshot = {
  window?: UsageTimeWindow
  hourly?: UsageHourlyPoint<CodexUsageDailyPoint>[]
  scanState: CodexUsageScanState
  summary: CodexUsageSummary
  daily: CodexUsageDailyPoint[]
  modelBreakdown: CodexUsageBreakdownRow[]
  projectBreakdown: CodexUsageBreakdownRow[]
  recentSessions: CodexUsageSessionRow[]
}
