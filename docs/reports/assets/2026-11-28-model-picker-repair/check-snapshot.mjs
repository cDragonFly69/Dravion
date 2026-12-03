import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const evidence = import.meta.dirname
const release = JSON.parse(readFileSync(path.join(evidence, 'release-snapshot.json'), 'utf8'))
const root = release.snapshotRoot
const temporary = mkdtempSync('/private/tmp/dravion-picker-snapshot-gate-')
const gitDir = path.join(temporary, 'gate.git')
cpSync('/private/tmp/dravion-picker-gate-NBSJ4o/gate.git', gitDir, { recursive: true })
const env = {
  ...process.env,
  GIT_DIR: gitDir,
  GIT_INDEX_FILE: path.join(gitDir, 'index'),
  GIT_WORK_TREE: root
}
const git = (args) =>
  execFileSync('git', args, {
    cwd: root,
    env,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024
  }).trim()
const files = Object.keys(release.changes).sort()
writeFileSync(path.join(gitDir, 'info/exclude'), '')
git(['read-tree', release.baseline])
git(['add', '-f', '--', ...files])
const untracked = git(['ls-files', '--others', '--exclude-standard', '-z'])
  .split('\0')
  .filter(Boolean)
writeFileSync(
  path.join(gitDir, 'info/exclude'),
  untracked.map((file) => '/' + file.replace(/[\[\]*?\\]/g, '\\$&')).join('\n') + '\n'
)
const changed = git(['diff', '--name-only', release.baseline]).split('\n').filter(Boolean).sort()
assert.deepEqual(changed, files)
writeFileSync(
  path.join(evidence, 'source-changes.diff'),
  git(['diff', '--binary', release.baseline]) + '\n'
)
writeFileSync(
  path.join(evidence, 'snapshot-gate.json'),
  JSON.stringify({ root, gitDir, base: release.baseline, files: changed }, null, 2) + '\n'
)
const args = process.argv.slice(2)
const result =
  args.length > 0
    ? spawnSync(args[0], args.slice(1), { cwd: root, env, stdio: 'inherit', timeout: 900000 })
    : spawnSync('pnpm', ['check:changed', `--base=${release.baseline}`, '--timeout=1'], {
        cwd: root,
        env,
        stdio: 'inherit',
        timeout: 900000
      })
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
assert.equal(hash(path.join(release.sourceRoot, '.git/index')), release.rootIndexSha256)
for (const [file, digest] of Object.entries(release.changes))
  assert.equal(hash(path.join(root, file)), digest, file)
if (result.error) throw result.error
process.exitCode = result.status ?? 1
