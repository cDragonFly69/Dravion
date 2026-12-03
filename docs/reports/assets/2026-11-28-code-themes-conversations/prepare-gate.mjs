// Reuses .dravion/icon-accounts/prepare-gate.cjs with independent Git metadata.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-code-themes-conversations')
const beforeRoot = '/private/tmp/dravion-code-sync-before-20261128'
const files = JSON.parse(readFileSync(path.join(evidence, 'change-manifest.json'), 'utf8')).map(
  (file) => ({
    path: file,
    new: !existsSync(path.join(beforeRoot, file)) && !existsSync(path.join('/private/tmp/dravion-code-theme-agent-before', file)),
    beforePath: existsSync(path.join('/private/tmp/dravion-code-theme-agent-before', file))
      ? path.join('/private/tmp/dravion-code-theme-agent-before', file)
      : path.join(beforeRoot, file)
  })
)
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const realIndex = path.join(root, '.git/index')
const indexBefore = hash(readFileSync(realIndex))
const directory = mkdtempSync('/private/tmp/dravion-code-sync-gate-')
const gitDir = path.join(directory, 'gate.git')
cpSync('/private/tmp/dravion-bots-workbuddy-gate.git', gitDir, { recursive: true })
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
  'electron.vite.config.ts'
])
for (const item of files) {
  const current = readFileSync(path.join(root, item.path))
  item.afterSha256 = hash(current)
  if (item.new) git(['update-index', '--force-remove', '--', item.path])
  else {
    assert.ok(existsSync(item.beforePath))
    const bytes = readFileSync(item.beforePath)
    item.beforeSha256 = hash(bytes)
    const object = git(['hash-object', '-w', '--stdin'], bytes)
    git(['update-index', '--add', '--cacheinfo', `100644,${object},${item.path}`])
  }
}
const tree = git(['write-tree'])
const base = git(
  ['commit-tree', tree, '-p', git(['rev-parse', 'HEAD'])],
  'Baseline before Code themes and conversation dock\n'
)
git(['update-ref', 'HEAD', base])
git(['add', '-f', '--', ...files.filter((item) => item.new).map((item) => item.path)])
const ignored = git(['ls-files', '--others', '--exclude-standard', '-z'])
  .split('\0')
  .filter(Boolean)
writeFileSync(
  path.join(gitDir, 'info/exclude'),
  ignored.map((file) => '/' + file.replace(/[\[\]*?\\]/g, '\\$&')).join('\n') +
    '\n/docs/reports/assets/2026-11-28-code-themes-conversations/\n/docs/reports/2026-11-28-code-themes-conversations.md\n'
)
const changed = git(['diff', '--name-only', base]).split('\n').filter(Boolean)
assert.deepEqual([...changed].sort(), files.map((item) => item.path).sort())
assert.equal(hash(readFileSync(realIndex)), indexBefore)
writeFileSync(path.join(evidence, 'source-changes.diff'), git(['diff', '--binary', base]) + '\n')
writeFileSync(
  path.join(evidence, 'source-changes.json'),
  JSON.stringify({ date: '2026-11-28', files }, null, 2) + '\n'
)
const record = {
  directory,
  gitDir,
  base,
  realIndexSha256: indexBefore,
  realIndexUnmodified: true,
  files: changed
}
writeFileSync(path.join(evidence, 'gate-base.json'), JSON.stringify(record, null, 2) + '\n')
console.log(
  JSON.stringify({ directory, gitDir, base, changed: changed.length, realIndexUnmodified: true })
)
