import type {
  CcSwitchApi,
  CcSwitchApp,
  CcSwitchOfficialCatalog
} from '../../../shared/cc-switch/cc-switch-types'

export type OfficialModelCatalogState = CcSwitchOfficialCatalog & { loading: boolean }
const EMPTY: OfficialModelCatalogState = { models: [], error: null, nextCheckAt: 0, loading: false }
const FAILURE_RETRY_MS = 60 * 60_000
const NETWORK_FAILURE: CcSwitchOfficialCatalog['error'] = 'network'
type Entry = {
  state: OfficialModelCatalogState
  hydrated: boolean
  hydration: Promise<void> | null
  request: Promise<void> | null
  listeners: Set<() => void>
}

export function createOfficialModelCatalogStore(api: Pick<CcSwitchApi, 'officialModels'>) {
  const entries = new Map<string, Entry>()
  const entryFor = (brand: string) => {
    let entry = entries.get(brand)
    if (!entry) {
      entry = {
        state: { ...EMPTY, loading: true },
        hydrated: false,
        hydration: null,
        request: null,
        listeners: new Set()
      }
      entries.set(brand, entry)
    }
    return entry
  }
  const publish = (entry: Entry, next: OfficialModelCatalogState) => {
    const models =
      JSON.stringify(entry.state.models) === JSON.stringify(next.models)
        ? entry.state.models
        : next.models
    entry.state = { ...next, models }
    for (const listener of entry.listeners) {
      listener()
    }
  }
  const hydrate = (app: CcSwitchApp, brand: string): Promise<void> => {
    const entry = entryFor(brand)
    if (entry.hydrated) {
      return Promise.resolve()
    }
    if (!entry.hydration) {
      entry.hydration = (async () => {
        try {
          const cached = await api.officialModels({ app, brand, cachedOnly: true })
          publish(entry, { ...cached, loading: false })
        } catch (error) {
          console.warn('[official-model-catalog]', error)
          publish(entry, {
            ...entry.state,
            error: NETWORK_FAILURE,
            loading: false,
            nextCheckAt: Date.now() + FAILURE_RETRY_MS
          })
        } finally {
          entry.hydrated = true
          entry.hydration = null
        }
      })()
    }
    return entry.hydration
  }
  const load = async (entry: Entry, app: CcSwitchApp, brand: string, refresh: boolean) => {
    try {
      await hydrate(app, brand)
      if (!refresh && entry.state.nextCheckAt > Date.now()) {
        return
      }
      publish(entry, { ...entry.state, loading: entry.state.models.length === 0 })
      const result = await api.officialModels({ app, brand, refresh })
      publish(entry, { ...result, loading: false })
    } catch (error) {
      console.warn('[official-model-catalog]', error)
      entry.hydrated = true
      publish(entry, {
        ...entry.state,
        error: NETWORK_FAILURE,
        loading: false,
        nextCheckAt: Date.now() + FAILURE_RETRY_MS
      })
    }
  }
  return {
    hydrate,
    snapshot: (brand: string) => entryFor(brand).state,
    subscribe(brand: string, listener: () => void) {
      const entry = entryFor(brand)
      entry.listeners.add(listener)
      return () => {
        entry.listeners.delete(listener)
      }
    },
    ensure(app: CcSwitchApp, brand: string, refresh = false): Promise<void> {
      const entry = entryFor(brand)
      if (entry.request) {
        return entry.request
      }
      if (entry.hydrated && !refresh && entry.state.nextCheckAt > Date.now()) {
        return Promise.resolve()
      }
      entry.request = load(entry, app, brand, refresh).finally(() => {
        entry.request = null
      })
      return entry.request
    }
  }
}

const stores = new WeakMap<CcSwitchApi, ReturnType<typeof createOfficialModelCatalogStore>>()
export function officialModelCatalogStore(api: CcSwitchApi) {
  let store = stores.get(api)
  if (!store) {
    store = createOfficialModelCatalogStore(api)
    stores.set(api, store)
  }
  return store
}

export const emptyOfficialModelCatalog = EMPTY
