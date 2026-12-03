import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const evidence = import.meta.dirname
const record = JSON.parse(readFileSync(path.join(evidence, 'release-snapshot.json'), 'utf8'))
const [program, ...args] = process.argv.slice(2)
assert.ok(program, 'A build or verification command is required')
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
for (const [file, digest] of Object.entries({ ...record.changes, ...record.archiveSupplements })) {
  assert.equal(sha(path.join(record.snapshotRoot, file)), digest, file)
}
const result = spawnSync(program, args, {
  cwd: record.snapshotRoot,
  stdio: 'inherit',
  env: { ...process.env, VITE_EXPOSE_STORE: 'false', ORCA_BUILD_COMMIT: 'c276d0b22a8a' }
})
assert.equal(sha(path.join(record.sourceRoot, '.git/index')), record.rootIndexSha256)
for (const [file, digest] of Object.entries({ ...record.changes, ...record.archiveSupplements })) {
  assert.equal(sha(path.join(record.snapshotRoot, file)), digest, file)
}
if (result.error) {
  throw result.error
}
process.exitCode = result.status ?? 1
