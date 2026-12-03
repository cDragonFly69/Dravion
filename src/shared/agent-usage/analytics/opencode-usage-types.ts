import type { UsageHourlyPoint, UsageTimeWindow } from './usage-hourly-types'

export type OpenCodeUsageScope = 'tavro' | 'all'
export type OpenCodeUsageRange = '24h' | '7d' | '30d' | '90d' | 'all'
export type OpenCodeUsageBreakdownKind = 'model' | 'project'

export type OpenCodeUsageScanState = {
  enabled: boolean
  isScanning: boolean
  lastScanStartedAt: number | null
  lastScanCompletedAt: number | null
  lastScanError: string | null
  hasAnyOpenCodeData: boolean
}

export type OpenCodeUsageSummary = {
  cacheWriteInputTokens?: number
  scope: OpenCodeUsageScope
  range: OpenCodeUsageRange
  sessions: number
  events: number
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
  estimatedCostUsd: number | null
  topModel: string | null
  topProject: string | null
  hasAnyOpenCodeData: boolean
}

export type OpenCodeUsageDailyPoint = {
  cacheWriteInputTokens?: number
  day: string
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
  reasoningOutputTokens: number
  totalTokens: number
  estimatedCostUsd?: number | null
  hasUnpricedUsage?: boolean
}

export type OpenCodeUsageBreakdownRow = {
  daily?: OpenCodeUsageDailyPoint[]
  hourly?: UsageHourlyPoint<OpenCodeUsageDailyPoint>[]
  cacheWriteInputTokens?: number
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
}

export type OpenCodeUsageSessionRow = {
  cacheWriteInputTokens?: number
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
}

export type OpenCodeUsageSnapshot = {
  window?: UsageTimeWindow
  hourly?: UsageHourlyPoint<OpenCodeUsageDailyPoint>[]
  hourlyUnavailable?: boolean
  scanState: OpenCodeUsageScanState
  summary: OpenCodeUsageSummary
  daily: OpenCodeUsageDailyPoint[]
  modelBreakdown: OpenCodeUsageBreakdownRow[]
  projectBreakdown: OpenCodeUsageBreakdownRow[]
  recentSessions: OpenCodeUsageSessionRow[]
}
