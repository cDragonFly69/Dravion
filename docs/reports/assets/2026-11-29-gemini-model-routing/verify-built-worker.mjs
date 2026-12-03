import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { Worker } from 'node:worker_threads'

const temporary = await mkdtemp(join(tmpdir(), 'tavro-model-catalog-built-'))
const dbPath = join(temporary, 'cc-switch.db')
const record = { passed: false, synthetic: true, workerTerminated: false, temporaryRemoved: false }
let worker
try {
  const database = new DatabaseSync(dbPath)
  try {
    database.exec('CREATE TABLE providers (id TEXT, app_type TEXT, name TEXT, category TEXT, settings_config TEXT)')
    database.prepare('INSERT INTO providers VALUES (?, ?, ?, ?, ?)').run(
      'fixture', 'claude', 'Synthetic Any', null,
      JSON.stringify({ env: { ANTHROPIC_BASE_URL: 'https://provider.invalid/v1', ANTHROPIC_AUTH_TOKEN: 'synthetic-key', ANTHROPIC_MODEL: 'gemini-2.5-pro' } })
    )
  } finally {
    database.close()
  }
  const providerId = `ccs-${createHash('sha256').update(JSON.stringify(['claude', 'fixture'])).digest('hex')}`
  worker = new Worker(resolve('out/main/foreign-sqlite-reader-entry.js'))
  const pending = once(worker, 'message', { signal: AbortSignal.timeout(10_000) })
  worker.postMessage({ id: 1, kind: 'ccSwitchModelCatalogSource', source: { app: 'claude', providerId }, dbPath })
  const [result] = await pending
  assert.equal(result.ok, true)
  assert.equal(result.value.app, 'claude')
  assert.equal(result.value.baseURL, 'https://provider.invalid')
  assert.equal(result.value.key, 'synthetic-key')
  assert.equal(result.value.bearer, true)
  assert.match(result.value.identity, /^[a-f0-9]{64}$/)
  record.normalizedBaseURL = result.value.baseURL
  record.passed = true
} finally {
  if (worker) {
    await worker.terminate()
    record.workerTerminated = worker.threadId === -1
  }
  await rm(temporary, { recursive: true, force: true })
  record.temporaryRemoved = true
  await writeFile(new URL('built-worker-result-official.json', import.meta.url), JSON.stringify(record, null, 2) + '\n')
}
console.log(JSON.stringify(record))
