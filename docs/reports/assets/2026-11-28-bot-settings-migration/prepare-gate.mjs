// Reuse the prior independent-Git gate, preserving the actual checkout and index.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const evidence = import.meta.dirname
const original = JSON.parse(readFileSync(path.join(evidence, 'change-base.json'), 'utf8'))
const prior = JSON.parse(
  readFileSync(path.join(evidence, '../2026-11-28-bot-brand-icons/gate-base.json'), 'utf8')
)
const added = [
  'src/renderer/src/components/bots/settings-view/BotWorkStatus.tsx',
  'src/renderer/src/components/bots/settings-view/BotLibraryFiles.tsx'
]
const files = [...original.files, ...added]
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
assert.equal(hash(readFileSync(path.join(root, '.git/index'))), original.realIndexSha256)
const directory = mkdtempSync('/private/tmp/dravion-bot-settings-gate-')
const gitDir = path.join(directory, 'gate.git')
cpSync(prior.gitDir, gitDir, { recursive: true })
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
for (const file of original.files) {
  const object = git(
    ['hash-object', '-w', '--stdin'],
    readFileSync(original.gateBeforeOverrides?.[file] ?? path.join(original.beforeRoot, file))
  )
  git(['update-index', '--add', '--cacheinfo', `100644,${object},${file}`])
}
for (const file of added) {
  git(['update-index', '--force-remove', '--', file])
}
const base = git(
  ['commit-tree', git(['write-tree']), '-p', git(['rev-parse', 'HEAD'])],
  'Baseline before Bot employee settings migration\n'
)
git(['update-ref', 'HEAD', base])
git(['add', '-f', '--', ...added])
const ignored = git(['ls-files', '--others', '--exclude-standard', '-z'])
  .split('\0')
  .filter(Boolean)
writeFileSync(
  path.join(gitDir, 'info/exclude'),
  `${ignored.map((file) => `/${file.replace(/[*?[\]\\]/g, '\\$&')}`).join('\n')}\n/docs/reports/assets/2026-11-28-bot-settings-migration/\n/docs/reports/2026-11-28-bot-settings-migration.md\n`
)
const changed = git(['diff', '--name-only', base]).split('\n').filter(Boolean)
assert.deepEqual([...changed].sort(), [...files].sort())
assert.equal(hash(readFileSync(path.join(root, '.git/index'))), original.realIndexSha256)
writeFileSync(
  path.join(evidence, 'gate-base.json'),
  `${JSON.stringify({ gitDir, base, files, realIndexSha256: original.realIndexSha256 }, null, 2)}\n`,
  { flag: 'wx' }
)
writeFileSync(
  path.join(evidence, 'source-changes.diff'),
  `${git(['diff', '--binary', base, '--', ...files])}\n`
)
writeFileSync(
  path.join(evidence, 'source-changes.json'),
  `${JSON.stringify(
    {
      files: files.map((file) => ({
        path: file,
        sha256: hash(readFileSync(path.join(root, file)))
      })),
      realIndexUnmodified: true
    },
    null,
    2
  )}\n`
)
console.log(JSON.stringify({ base, gitDir, files: files.length, realIndexUnmodified: true }))
