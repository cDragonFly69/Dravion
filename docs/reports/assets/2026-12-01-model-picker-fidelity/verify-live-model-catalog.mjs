import { writeFile } from 'node:fs/promises'
import {
  listCcSwitchProviders,
  resolveCcSwitchProvider
} from '../../../../src/main/cc-switch/cc-switch-provider.ts'
import { fetchCcSwitchModelCatalog } from '../../../../src/main/cc-switch/cc-switch-model-catalog.ts'

const selected = []
const configuration = []
for (const app of ['codex', 'claude']) {
  const providers = listCcSwitchProviders(app)
  configuration.push({
    app,
    sourceCount: providers.length,
    officialSubscriptionCount: providers.filter(
      (provider) => provider.authentication === 'official'
    ).length,
    configuredApiCount: providers.filter((provider) => provider.authentication === 'api').length
  })
  for (const entry of providers) {
    if (entry.authentication !== 'api' || entry.unavailableReason) continue
    const source = resolveCcSwitchProvider({ app, providerId: entry.id, model: 'catalog' })
    const host = new URL(source.baseURL).hostname
    if (entry.current || (app === 'codex' && host === 'api.deepseek.com')) {
      selected.push({ source, current: entry.current })
    }
  }
}

const sources = await Promise.all(
  selected.map(async ({ source, current }) => {
    const requests = []
    const result = {
      app: source.app,
      host: new URL(source.baseURL).hostname,
      current,
      transport: 'production catalog parser with Node fetch; no message generation',
      requests
    }
    try {
      const models = await fetchCcSwitchModelCatalog(source, async (url, init) => {
        const response = await fetch(url, init)
        requests.push({ path: new URL(url).pathname, status: response.status })
        return response
      })
      return {
        ...result,
        ok: true,
        count: models.length,
        examples: models.slice(0, 6).map((model) => model.id)
      }
    } catch (error) {
      return { ...result, ok: false, error: error.message }
    }
  })
)

const result = { timestamp: new Date().toISOString(), configuration, sources }
await writeFile(
  new URL('./live-model-catalog.json', import.meta.url),
  `${JSON.stringify(result, null, 2)}\n`
)
console.log(JSON.stringify(result, null, 2))
