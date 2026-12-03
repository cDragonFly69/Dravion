import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'
import { listCcSwitchProviders } from '../../../../src/main/cc-switch/cc-switch-provider'

const database = path.join(homedir(), '.cc-switch', 'cc-switch.db')
const digest = async () => createHash('sha256').update(await readFile(database)).digest('hex')
const before = await digest()
const clients = (['codex', 'claude'] as const).map((app) => {
  const providers = listCcSwitchProviders(app)
  const models = providers.flatMap((provider) => provider.models.filter((model) => model.configured))
  return {
    app,
    providerCount: providers.length,
    providersWithConfiguredModels: providers.filter((provider) => provider.models.some((model) => model.configured)).length,
    configuredModelCount: models.length,
    namedModelCount: models.filter((model) => model.label !== model.id).length,
    officialSources: providers.filter((provider) => provider.authentication === 'official').length,
    unavailableSources: providers.filter((provider) => provider.unavailableReason).length
  }
})
const unchanged = before === await digest()
assert.equal(unchanged, true)
const result = { source: 'Read-only local CCS database; counts only, no credentials or user database copied', clients, databaseUnchanged: unchanged }
await writeFile(new URL('./local-read-result.json', import.meta.url), JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result))
