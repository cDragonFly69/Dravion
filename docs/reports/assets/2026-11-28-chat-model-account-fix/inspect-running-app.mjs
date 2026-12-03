import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const { RuntimeClient } = await import(pathToFileURL(path.join(root, 'out/cli/runtime/client.js')).href)
const client = new RuntimeClient('/Users/dragonfly/Library/Application Support/orca', 5000, null, null)
const status = (await client.getCliStatus()).result
const listing = (await client.call('agent.list', {})).result
const states = {}
for (const agent of listing.agents) states[agent.state] = (states[agent.state] ?? 0) + 1
const record = {
  checkedAt: new Date().toISOString(),
  app: status.app,
  reachable: status.runtime.reachable,
  states,
  truncated: listing.truncated,
  openAgents: listing.agents.length,
  contentStored: false
}
if (process.argv[2]) await writeFile(path.resolve(process.argv[2]), `${JSON.stringify(record, null, 2)}\n`)
console.log(JSON.stringify(record))
