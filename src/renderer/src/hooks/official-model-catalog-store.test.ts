import { afterEach, expect, test, vi } from 'vitest'
import type { CcSwitchOfficialCatalog } from '../../../shared/cc-switch/cc-switch-types'
import { createOfficialModelCatalogStore } from './official-model-catalog-store'

afterEach(() => vi.useRealTimers())

test('subscribers retain saved models while one shared check runs, and reopening never restarts a fresh catalog', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(1000)
  const saved: CcSwitchOfficialCatalog = {
    models: [{ id: 'gpt-saved', label: 'Saved', reasoningLevels: [] }],
    error: null,
    nextCheckAt: 0
  }
  let finish!: (value: CcSwitchOfficialCatalog) => void
  const update = new Promise<CcSwitchOfficialCatalog>((resolve) => {
    finish = resolve
  })
  const requests: unknown[] = []
  const store = createOfficialModelCatalogStore({
    officialModels: async (request) => {
      requests.push(request)
      return request.cachedOnly ? saved : update
    }
  })
  const snapshots: ReturnType<typeof store.snapshot>[] = []
  const unsubscribe = store.subscribe('openai', () => snapshots.push(store.snapshot('openai')))
  const loading = store.ensure('codex', 'openai')
  expect(store.ensure('claude', 'openai', true)).toBe(loading)
  await Promise.resolve()
  await Promise.resolve()
  expect(store.snapshot('openai').models).toBe(saved.models)
  expect(store.snapshot('openai').loading).toBe(false)
  finish({ ...saved, error: 'network', nextCheckAt: 61_000 })
  await loading
  expect(store.snapshot('openai').models).toBe(saved.models)
  expect(store.snapshot('openai').error).toBe('network')
  await store.ensure('codex', 'openai')
  unsubscribe()
  await store.ensure('claude', 'openai')
  expect(requests).toEqual([
    { app: 'codex', brand: 'openai', cachedOnly: true },
    { app: 'codex', brand: 'openai', refresh: false }
  ])
  expect(snapshots.every((state) => state.models.length > 0 && !state.loading)).toBe(true)
})

test('startup hydration restores the disk revision before subscription without starting a remote update', async () => {
  const saved: CcSwitchOfficialCatalog = {
    models: [{ id: 'gpt-saved', label: 'Saved revision', reasoningLevels: [] }],
    error: null,
    nextCheckAt: Number.MAX_SAFE_INTEGER
  }
  const calls: unknown[] = []
  const store = createOfficialModelCatalogStore({
    officialModels: async (input) => {
      calls.push(input)
      return saved
    }
  })
  await Promise.all([store.hydrate('codex', 'openai'), store.hydrate('claude', 'openai')])
  expect(store.snapshot('openai')).toEqual({ ...saved, loading: false })
  await store.ensure('codex', 'openai')
  expect(calls).toEqual([{ app: 'codex', brand: 'openai', cachedOnly: true }])
})
