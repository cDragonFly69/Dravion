import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  ensureFixtureServer,
  callFixtureServer,
  stopFixtureServer
} from '../../../../config/scripts/component-fixtures/fixture-server-client.mjs'

const server = await ensureFixtureServer()
let results
let stopped = false
try {
  results = await callFixtureServer(server.url, 'shot', {
    ids: ['*task-page/github/listing/SourceError*'],
    theme: 'both', scale: 1,
    outDir: path.join(import.meta.dirname, 'fixtures')
  })
  assert.equal(results.error, undefined, JSON.stringify(results))
  assert.equal(results.results?.length, 6)
  assert.ok(results.results.every((r) => !r.error && !r.pageErrors?.length), JSON.stringify(results))
} finally {
  if (server.started) stopped = await stopFixtureServer()
  writeFileSync(path.join(import.meta.dirname, 'fixtures.json'), JSON.stringify({ ...results,
    serverStartedByThisRun: server.started, ownedServerStopped: stopped }, null, 2))
}
console.log(JSON.stringify({ shots: results.results.length, ownedServerStopped: stopped }))
