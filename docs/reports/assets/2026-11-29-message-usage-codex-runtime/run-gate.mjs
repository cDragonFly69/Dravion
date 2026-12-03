import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const evidence = import.meta.dirname
const gate = JSON.parse(readFileSync(path.join(evidence, 'gate-base.json'), 'utf8'))
const started = performance.now()
const result = spawnSync('timeout', ['900', 'pnpm', 'check:changed', `--base=${gate.base}`, '--timeout=1'], {
  cwd: root,
  env: { ...process.env, GIT_DIR: gate.gitDir, GIT_INDEX_FILE: path.join(gate.gitDir, 'index'), GIT_WORK_TREE: root },
  encoding: 'utf8',
  maxBuffer: 16 * 1024 * 1024,
  timeout: 905_000
})
const indexUnmodified = createHash('sha256').update(readFileSync(path.join(root, '.git/index'))).digest('hex') === gate.realIndexSha256
writeFileSync(path.join(evidence, 'gate-output.txt'), `${result.stdout ?? ''}${result.stderr ?? ''}`)
writeFileSync(path.join(evidence, 'gate-result.json'), `${JSON.stringify({ exitCode: result.status, signal: result.signal, error: result.error?.message, durationMs: Math.round(performance.now() - started), indexUnmodified }, null, 2)}\n`)
console.log(JSON.stringify({ exitCode: result.status, indexUnmodified, error: result.error?.message }))
assert.equal(indexUnmodified, true)
if (result.error) throw result.error
process.exitCode = result.status ?? 1
