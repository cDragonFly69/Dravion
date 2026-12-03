import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-code-themes-conversations')
const gate = JSON.parse(readFileSync(path.join(evidence, 'gate-base.json'), 'utf8'))
const result = spawnSync('pnpm', ['check:changed', `--base=${gate.base}`, '--timeout=1'], {
  cwd: root,
  env: {
    ...process.env,
    GIT_DIR: gate.gitDir,
    GIT_INDEX_FILE: path.join(gate.gitDir, 'index'),
    GIT_WORK_TREE: root
  },
  stdio: 'inherit',
  timeout: 900000
})
assert.equal(
  createHash('sha256')
    .update(readFileSync(path.join(root, '.git/index')))
    .digest('hex'),
  gate.realIndexSha256
)
if (result.error) {
  throw result.error
}
process.exitCode = result.status ?? 1
