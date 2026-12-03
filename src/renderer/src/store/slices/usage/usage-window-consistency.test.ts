import { expect, it } from 'vitest'
import { createStore } from 'zustand/vanilla'
import type { AppState } from '../../types'
import type { MuseUsageSnapshot } from '../../../../../shared/agent-usage/analytics/muse-usage-types'
import type { MuseUsageTypes } from './usage-provider-slice-contract'
import { createUsageProviderSlice } from './usage-provider-slice'

function snapshot(untilTime: string, tokens: number): MuseUsageSnapshot {
  const totals = {
    inputTokens: tokens,
    cachedInputTokens: 0,
    outputTokens: 0,
    reasoningOutputTokens: 0,
    totalTokens: tokens
  }
  return {
    window: { sinceTime: '2026-12-02T12:00:00.000Z', untilTime },
    scanState: {
      enabled: true,
      isScanning: false,
      lastScanCompletedAt: 1,
      lastScanStartedAt: 1,
      lastScanError: null,
      hasAnyMuseData: true
    },
    summary: {
      ...totals,
      scope: 'all',
      range: '24h',
      sessions: 1,
      events: 1,
      topModel: 'model',
      topProject: null,
      hasAnyMuseData: true
    },
    daily: [{ ...totals, day: '2026-12-03' }],
    hourly: [{ ...totals, hour: '2026-12-03T11:00:00.000Z' }],
    modelBreakdown: [{ ...totals, key: 'model', label: 'Model', sessions: 1, events: 1 }],
    projectBreakdown: [],
    recentSessions: []
  }
}

it('honors a forced refresh admitted before an ordinary read starts', async () => {
  const until = '2026-12-03T12:00:00.000Z'
  let tokens = 10
  const slice = createUsageProviderSlice<'muse', 'Muse', MuseUsageTypes>({
    prefix: 'muse',
    name: 'Muse',
    initialScope: 'all',
    initialRange: '24h',
    hasCachedData: () => true,
    getApi: () => ({
      getScanState: async () => snapshot(until, tokens).scanState,
      setEnabled: async () => snapshot(until, tokens).scanState,
      refresh: async (args) => {
        if (args?.force) {
          tokens = 20
        }
        return snapshot(until, tokens).scanState
      },
      getSnapshot: async () => snapshot(until, tokens)
    })
  })
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: Only the usage slice and its host identity are exercised.
  const store = createStore<AppState>(
    (set, get, api) =>
      ({ ...slice(set, get, api), statsHost: { kind: 'local' }, statsHostEpoch: 0 }) as AppState
  )
  await Promise.all([store.getState().fetchMuseUsage(), store.getState().refreshMuseUsage(until)])
  expect(store.getState().museUsageSummary?.inputTokens).toBe(20)
  expect(store.getState().museUsageScanState?.isScanning).toBe(false)
})

it('clears the old window immediately and rejects its in-flight response after the end time changes', async () => {
  const firstUntil = '2026-12-03T12:00:00.000Z'
  const nextUntil = '2026-12-03T13:00:00.000Z'
  const firstStarted = Promise.withResolvers<void>()
  const nextStarted = Promise.withResolvers<void>()
  const firstResponse = Promise.withResolvers<MuseUsageSnapshot>()
  const nextResponse = Promise.withResolvers<MuseUsageSnapshot>()
  const scanState = snapshot(firstUntil, 10).scanState
  const slice = createUsageProviderSlice<'muse', 'Muse', MuseUsageTypes>({
    prefix: 'muse',
    name: 'Muse',
    initialScope: 'all',
    initialRange: '7d',
    hasCachedData: () => true,
    getApi: () => ({
      getScanState: async () => scanState,
      setEnabled: async () => scanState,
      refresh: async () => scanState,
      getSnapshot: ({ untilTime }) => {
        if (untilTime === firstUntil) {
          firstStarted.resolve()
          return firstResponse.promise
        }
        nextStarted.resolve()
        return nextResponse.promise
      }
    })
  })
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: This fixture exercises only the real usage slice and its host identity fields.
  const store = createStore<AppState>(
    (set, get, api) =>
      ({ ...slice(set, get, api), statsHost: { kind: 'local' }, statsHostEpoch: 0 }) as AppState
  )
  const cached = snapshot('2026-12-03T10:00:00.000Z', 999)
  store.setState({
    museUsageSummary: cached.summary,
    museUsageHourly: cached.hourly,
    museUsageModelBreakdown: cached.modelBreakdown,
    museUsageWindow: cached.window
  })
  const writtenWindows: string[] = []
  const unsubscribe = store.subscribe((state) => {
    if (state.museUsageWindow) {
      writtenWindows.push(state.museUsageWindow.untilTime)
    }
  })
  try {
    const first = store.getState().setMuseUsageRange('24h', firstUntil)
    expect(store.getState()).toMatchObject({
      museUsageSummary: null,
      museUsageHourly: undefined,
      museUsageModelBreakdown: [],
      museUsageWindow: undefined
    })
    await firstStarted.promise
    const next = store.getState().setMuseUsageRange('24h', nextUntil)
    firstResponse.resolve(snapshot(firstUntil, 10))
    await nextStarted.promise
    expect(store.getState().museUsageSummary).toBeNull()
    nextResponse.resolve(snapshot(nextUntil, 20))
    await Promise.all([first, next])
    expect(store.getState().museUsageSummary?.inputTokens).toBe(20)
    expect(store.getState().museUsageHourly?.[0].inputTokens).toBe(20)
    expect(store.getState().museUsageModelBreakdown[0].inputTokens).toBe(20)
    expect(new Set(writtenWindows)).toEqual(new Set([nextUntil]))
  } finally {
    unsubscribe()
  }
})
