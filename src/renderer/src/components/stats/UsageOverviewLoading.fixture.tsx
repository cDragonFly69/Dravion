import { defineFixture } from '../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../shared/tavro-profiles/constants'
import { UsageOverviewPane } from './UsageOverviewPane'
import { openT3UsageModal, T3UsageModalHost } from './t3-code/T3UsageModal'

type Phase = 'loading' | 'scanning' | 'readFailed' | 'scanFailed' | 'empty' | 'ready'

function scenario(phase: Phase, modal: boolean) {
  const completed = phase === 'empty' || phase === 'ready'
  const ready = phase === 'ready'
  const disabled = {
    enabled: false,
    isScanning: false,
    lastScanStartedAt: null,
    lastScanCompletedAt: null,
    lastScanError: null
  }
  const observe = () => () => {}
  return defineFixture({
    width: 1120,
    render: () => (modal ? <T3UsageModalHost /> : <UsageOverviewPane />),
    interact: () => {
      if (modal) {
        openT3UsageModal('tokens')
      }
    },
    store: {
      settings: { ...getDefaultSettings('/fixture'), uiLanguage: 'zh' },
      claudeUsageScanState: { ...disabled, hasAnyClaudeData: false },
      openCodeUsageScanState: { ...disabled, hasAnyOpenCodeData: false },
      museUsageScanState: { ...disabled, hasAnyMuseData: false },
      codexUsageScanState:
        phase === 'loading' || phase === 'readFailed'
          ? null
          : {
              enabled: true,
              isScanning: phase === 'scanning',
              lastScanStartedAt: Date.UTC(2026, 11, 2, 10),
              lastScanCompletedAt: completed ? Date.UTC(2026, 11, 2, 10, 1) : null,
              lastScanError: phase === 'scanFailed' ? 'Synthetic scan error' : null,
              hasAnyCodexData: ready
            },
      codexUsageFailure:
        phase === 'readFailed'
          ? { read: true, refresh: false, setting: false, terminal: false }
          : null,
      codexUsageSummary: ready
        ? {
            scope: 'tavro',
            range: '30d',
            sessions: 2,
            events: 4,
            inputTokens: 30_000,
            cachedInputTokens: 20_000,
            outputTokens: 6_000,
            reasoningOutputTokens: 1_000,
            totalTokens: 36_000,
            estimatedCostUsd: null,
            hasUnpricedModels: true,
            topModel: null,
            topProject: null,
            hasAnyCodexData: true
          }
        : null,
      observeClaudeUsage: observe,
      observeCodexUsage: observe,
      observeOpenCodeUsage: observe,
      observeMuseUsage: observe,
      refreshClaudeUsage: async () => {},
      refreshCodexUsage: async () => {},
      refreshOpenCodeUsage: async () => {},
      refreshMuseUsage: async () => {}
    }
  })
}

export const modalLoading = scenario('loading', true)
export const modalScanning = scenario('scanning', true)
export const modalReadFailed = scenario('readFailed', true)
export const modalScanFailed = scenario('scanFailed', true)
export const modalEmpty = scenario('empty', true)
export const modalReady = scenario('ready', true)
export const paneLoading = scenario('loading', false)
export const paneScanning = scenario('scanning', false)
export const paneReadFailed = scenario('readFailed', false)
export const paneEmpty = scenario('empty', false)
export const paneReady = scenario('ready', false)
