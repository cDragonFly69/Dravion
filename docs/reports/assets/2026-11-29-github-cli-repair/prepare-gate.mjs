// Uses a separate Git index and object database; the real index is read-only.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const evidence = import.meta.dirname
const original = JSON.parse(readFileSync(path.join(evidence, 'change-base.json'), 'utf8'))
const files = original.files.filter(
  (file) => !readFileSync(file).equals(readFileSync(path.join(original.beforeRoot, file)))
)
const newFiles = original.newFiles ?? []
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
assert.equal(hash(readFileSync('.git/index')), original.realIndexSha256)
const gitDir = path.join(mkdtempSync('/private/tmp/dravion-github-cli-gate-'), 'gate.git')
cpSync('/private/tmp/dravion-bot-settings-gate-AYOpZy/gate.git', gitDir, { recursive: true })
const env = {
  ...process.env,
  GIT_DIR: gitDir,
  GIT_INDEX_FILE: path.join(gitDir, 'index'),
  GIT_WORK_TREE: root,
  GIT_AUTHOR_NAME: 'Verification',
  GIT_AUTHOR_EMAIL: 'verification@localhost',
  GIT_COMMITTER_NAME: 'Verification',
  GIT_COMMITTER_EMAIL: 'verification@localhost'
}
const git = (args, input) =>
  execFileSync('git', args, {
    cwd: root,
    env,
    encoding: 'utf8',
    input,
    maxBuffer: 64 * 1024 * 1024
  }).trim()
mkdirSync(path.join(gitDir, 'info'), { recursive: true })
writeFileSync(path.join(gitDir, 'info/exclude'), '')
git(['read-tree', 'HEAD'])
git([
  'add',
  '--',
  'src',
  'config',
  'tests',
  'native',
  'cloud',
  'mobile',
  'scripts',
  'resources',
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'tsconfig.json',
  'electron.vite.config.ts',
  'docs/requirements.md',
  'docs/milestones/OT-desktop.md',
  'docs/decisions.md',
  'docs/source-provenance.md'
])
for (const file of files) {
  const object = git(
    ['hash-object', '-w', '--stdin'],
    readFileSync(path.join(original.beforeRoot, file))
  )
  git(['update-index', '--add', '--cacheinfo', `100644,${object},${file}`])
}
for (const file of newFiles) {
  git(['update-index', '--force-remove', '--', file])
}
const base = git(
  ['commit-tree', git(['write-tree']), '-p', git(['rev-parse', 'HEAD'])],
  'Baseline before GitHub CLI setup repair\n'
)
git(['update-ref', 'HEAD', base])
files.push(...newFiles)
git(['add', '--', ...files])
const ignored = git(['ls-files', '--others', '--exclude-standard', '-z'])
  .split('\0')
  .filter(Boolean)
writeFileSync(
  path.join(gitDir, 'info/exclude'),
  `${ignored.map((file) => `/${file.replace(/[*?[\]\\]/g, '\\$&')}`).join('\n')}\n/docs/reports/\n`
)
assert.deepEqual(git(['diff', '--name-only', base]).split('\n').sort(), files.sort())
assert.equal(hash(readFileSync('.git/index')), original.realIndexSha256)
writeFileSync(
  path.join(evidence, 'gate-base.json'),
  `${JSON.stringify({ gitDir, base, files, realIndexSha256: original.realIndexSha256 }, null, 2)}\n`,
  { flag: 'wx' }
)
console.log(JSON.stringify({ base, gitDir, files: files.length, realIndexUnmodified: true }))
