import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { serverStatePath } from '../../../../config/scripts/component-fixtures/fixture-paths.mjs'

const evidence = import.meta.dirname
const round = process.argv[2] ?? 'initial'
assert.match(round, /^[a-z0-9-]+$/)
assert.equal(
  existsSync(serverStatePath),
  false,
  'Do not reuse or close another task’s fixture server'
)
const script = 'config/scripts/component-fixtures/fixtures-shot.mjs'
const record = { startedAt: new Date().toISOString(), passed: false, cleanup: false, results: [] }
try {
  const result = spawnSync(
    process.execPath,
    [
      script,
      'bots/BotBrandPictures:picker',
      'bots/BotBrandPictures:narrow',
      'bots/BotBrandPictures:claude',
      'bots/BotBrandPictures:codex',
      'bots/BotBrandPictures:workbuddy',
      'bots/BotBrandPictures:deepseek',
      'bots/BotBrandPictures:doubao',
      '--theme',
      'both',
      '--out',
      path.join(evidence, `screenshots-${round}`),
      '--json'
    ],
    { cwd: process.cwd(), encoding: 'utf8', timeout: 240_000, maxBuffer: 8 * 1024 * 1024 }
  )
  record.output = result.stdout
  record.stderr = result.stderr
  if (result.error) {
    throw result.error
  }
  assert.equal(result.status, 0, result.stderr)
  const payload = JSON.parse(result.stdout)
  record.results = payload.results
  assert.equal(record.results.length, 14)
  assert.ok(record.results.every((item) => !item.error && item.pageErrors.length === 0))
  record.passed = true
} finally {
  const stopped = spawnSync(process.execPath, [script, '--stop'], {
    cwd: process.cwd(),
    encoding: 'utf8',
    timeout: 15_000
  })
  record.cleanup = stopped.status === 0 && !existsSync(serverStatePath)
  record.stopOutput = stopped.stdout
  record.finishedAt = new Date().toISOString()
  if (existsSync(serverStatePath)) {
    record.serverState = readFileSync(serverStatePath, 'utf8')
  }
  writeFileSync(
    path.join(evidence, `fixtures-${round}.json`),
    `${JSON.stringify(record, null, 2)}\n`,
    { flag: 'wx' }
  )
  assert.equal(record.cleanup, true, 'Fixture server did not stop')
}
console.log(
  JSON.stringify({
    passed: record.passed,
    screenshots: record.results.length,
    cleanup: record.cleanup
  })
)
