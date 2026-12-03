import { defineFixture } from '../../component-fixtures/component-fixture'
import { UsageOverviewPane } from './UsageOverviewPane'

const dates = [
  '2026-11-26',
  '2026-11-27',
  '2026-11-28',
  '2026-11-29',
  '2026-11-30',
  '2026-12-01',
  '2026-12-02'
]

export const reference = defineFixture({
  width: 1120,
  render: () => <UsageOverviewPane />,
  store: {
    claudeUsageFailure: null,
    claudeUsageScanState: {
      enabled: true,
      isScanning: false,
      lastScanStartedAt: null,
      lastScanCompletedAt: Date.parse('2026-12-02T10:30:00Z'),
      lastScanError: null,
      hasAnyClaudeData: true
    },
    claudeUsageScope: 'tavro',
    claudeUsageRange: '30d',
    claudeUsageSummary: {
      scope: 'tavro',
      range: '30d',
      sessions: 42,
      turns: 218,
      zeroCacheReadTurns: 12,
      inputTokens: 1_480_000,
      outputTokens: 286_000,
      cacheReadTokens: 3_250_000,
      cacheWriteTokens: 82_000,
      cacheReuseRate: 0.69,
      estimatedCostUsd: 42.81,
      hasUnpricedModels: false,
      topModel: 'claude-sonnet-4-5',
      topProject: 'tavro',
      hasAnyClaudeData: true
    },
    claudeUsageDaily: dates.map((day, index) => ({
      day,
      estimatedCostUsd: [3.71, 4.8, 4.6, 6.5, 7.2, 7.9, 8.1][index],
      hasUnpricedUsage: false,
      inputTokens: 160_000 + index * 21_000,
      outputTokens: 25_000 + index * 4_500,
      cacheReadTokens: 360_000 + index * 38_000,
      cacheWriteTokens: 9_000 + index * 1_400
    })),
    claudeUsageModelBreakdown: [
      {
        key: 'claude-sonnet-4-5',
        label: 'claude-sonnet-4-5',
        sessions: 38,
        turns: 192,
        inputTokens: 1_200_000,
        outputTokens: 240_000,
        cacheReadTokens: 2_950_000,
        cacheWriteTokens: 74_000,
        estimatedCostUsd: 34.4
      },
      {
        key: 'claude-opus-4-5',
        label: 'claude-opus-4-5',
        sessions: 4,
        turns: 26,
        inputTokens: 280_000,
        outputTokens: 46_000,
        cacheReadTokens: 300_000,
        cacheWriteTokens: 8_000,
        estimatedCostUsd: 8.41
      }
    ],
    claudeUsageProjectBreakdown: [],
    claudeUsageRecentSessions: [],
    observeClaudeUsage: () => () => {},
    refreshClaudeUsage: async () => {},
    enableClaudeUsage: async () => {},
    setClaudeUsageScope: async () => {},
    setClaudeUsageRange: async () => {},
    codexUsageFailure: null,
    codexUsageScanState: {
      enabled: true,
      isScanning: false,
      lastScanStartedAt: null,
      lastScanCompletedAt: Date.parse('2026-12-02T10:27:00Z'),
      lastScanError: null,
      hasAnyCodexData: true
    },
    codexUsageScope: 'tavro',
    codexUsageRange: '30d',
    codexUsageSummary: {
      scope: 'tavro',
      range: '30d',
      sessions: 31,
      events: 468,
      inputTokens: 2_120_000,
      cachedInputTokens: 1_860_000,
      outputTokens: 216_000,
      reasoningOutputTokens: 118_000,
      totalTokens: 2_336_000,
      estimatedCostUsd: 31.26,
      hasUnpricedModels: false,
      topModel: 'gpt-5.1-codex',
      topProject: 'tavro',
      hasAnyCodexData: true
    },
    codexUsageDaily: dates.map((day, index) => ({
      day,
      estimatedCostUsd: [3.16, 3.8, 4.2, 3.9, 4.7, 5.3, 6.2][index],
      hasUnpricedUsage: false,
      inputTokens: 240_000 + index * 36_000,
      cachedInputTokens: 207_000 + index * 30_000,
      outputTokens: 25_000 + index * 5_000,
      reasoningOutputTokens: 14_000 + index * 2_500,
      totalTokens: 265_000 + index * 41_000
    })),
    codexUsageModelBreakdown: [
      {
        key: 'gpt-5.1-codex',
        label: 'gpt-5.1-codex',
        sessions: 26,
        events: 401,
        inputTokens: 1_810_000,
        cachedInputTokens: 1_590_000,
        outputTokens: 194_000,
        reasoningOutputTokens: 102_000,
        totalTokens: 2_004_000,
        estimatedCostUsd: 27.9,
        hasInferredPricing: false
      },
      {
        key: 'gpt-5.1',
        label: 'gpt-5.1',
        sessions: 5,
        events: 67,
        inputTokens: 310_000,
        cachedInputTokens: 270_000,
        outputTokens: 22_000,
        reasoningOutputTokens: 16_000,
        totalTokens: 332_000,
        estimatedCostUsd: 3.36,
        hasInferredPricing: false
      }
    ],
    codexUsageProjectBreakdown: [],
    codexUsageRecentSessions: [],
    observeCodexUsage: () => () => {},
    refreshCodexUsage: async () => {},
    enableCodexUsage: async () => {},
    setCodexUsageScope: async () => {},
    setCodexUsageRange: async () => {},
    openCodeUsageFailure: null,
    openCodeUsageScanState: {
      enabled: true,
      isScanning: false,
      lastScanStartedAt: null,
      lastScanCompletedAt: Date.parse('2026-12-02T10:22:00Z'),
      lastScanError: null,
      hasAnyOpenCodeData: true
    },
    openCodeUsageScope: 'tavro',
    openCodeUsageRange: '30d',
    openCodeUsageSummary: {
      scope: 'tavro',
      range: '30d',
      sessions: 14,
      events: 176,
      inputTokens: 640_000,
      cachedInputTokens: 220_000,
      outputTokens: 98_000,
      reasoningOutputTokens: 38_000,
      totalTokens: 738_000,
      estimatedCostUsd: 9.12,
      topModel: 'claude-sonnet-4-5',
      topProject: 'tavro',
      hasAnyOpenCodeData: true
    },
    openCodeUsageDaily: dates.map((day, index) => ({
      day,
      estimatedCostUsd: [0.82, 1, 1.4, 1.1, 1.3, 1.7, 1.8][index],
      hasUnpricedUsage: false,
      inputTokens: 70_000 + index * 12_000,
      cachedInputTokens: 25_000 + index * 4_000,
      outputTokens: 12_000 + index * 2_000,
      reasoningOutputTokens: 5_000 + index * 700,
      totalTokens: 82_000 + index * 14_000
    })),
    openCodeUsageModelBreakdown: [
      {
        key: 'claude-sonnet-4-5',
        label: 'claude-sonnet-4-5',
        sessions: 14,
        events: 176,
        inputTokens: 640_000,
        cachedInputTokens: 220_000,
        outputTokens: 98_000,
        reasoningOutputTokens: 38_000,
        totalTokens: 738_000,
        estimatedCostUsd: 9.12
      }
    ],
    openCodeUsageProjectBreakdown: [],
    openCodeUsageRecentSessions: [],
    observeOpenCodeUsage: () => () => {},
    refreshOpenCodeUsage: async () => {},
    enableOpenCodeUsage: async () => {},
    setOpenCodeUsageScope: async () => {},
    setOpenCodeUsageRange: async () => {},
    museUsageFailure: null,
    museUsageScanState: {
      enabled: true,
      isScanning: false,
      lastScanStartedAt: null,
      lastScanCompletedAt: Date.parse('2026-12-02T10:15:00Z'),
      lastScanError: null,
      hasAnyMuseData: true
    },
    museUsageScope: 'tavro',
    museUsageRange: '30d',
    museUsageSummary: {
      scope: 'tavro',
      range: '30d',
      sessions: 9,
      events: 118,
      inputTokens: 260_000,
      cachedInputTokens: 35_000,
      outputTokens: 56_000,
      reasoningOutputTokens: 22_000,
      totalTokens: 316_000,
      topModel: 'deepseek-v3.2',
      topProject: 'tavro',
      hasAnyMuseData: true
    },
    museUsageDaily: dates.map((day, index) => ({
      day,
      inputTokens: 29_000 + index * 5_000,
      cachedInputTokens: 4_000 + index * 700,
      outputTokens: 6_000 + index * 1_300,
      reasoningOutputTokens: 2_000 + index * 500,
      totalTokens: 35_000 + index * 6_300
    })),
    museUsageModelBreakdown: [
      {
        key: 'deepseek-v3.2',
        label: 'deepseek-v3.2',
        sessions: 9,
        events: 118,
        inputTokens: 260_000,
        cachedInputTokens: 35_000,
        outputTokens: 56_000,
        reasoningOutputTokens: 22_000,
        totalTokens: 316_000
      }
    ],
    museUsageProjectBreakdown: [],
    museUsageRecentSessions: [],
    observeMuseUsage: () => () => {},
    refreshMuseUsage: async () => {},
    enableMuseUsage: async () => {},
    setMuseUsageScope: async () => {},
    setMuseUsageRange: async () => {}
  }
})
