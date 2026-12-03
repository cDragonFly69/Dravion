import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const evidence = import.meta.dirname
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const realIndexSha256 = hash(readFileSync('.git/index'))
const taskDirectory = mkdtempSync('/private/tmp/dravion-orca-refresh-')
const gitDir = path.join(taskDirectory, 'gate.git')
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
const git = (args, input) => execFileSync('git', args, {
  cwd: root, env, encoding: 'utf8', input, maxBuffer: 64 * 1024 * 1024
}).trim()
mkdirSync(path.join(gitDir, 'info'), { recursive: true })
writeFileSync(path.join(gitDir, 'info/exclude'), '')
git(['read-tree', '--empty'])
const paths = [
  'src', 'config', 'tests', 'native', 'cloud', 'mobile', 'scripts', 'resources',
  'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'tsconfig.json',
  'electron.vite.config.ts', '.gitignore', '.gitattributes', 'AGENTS.md',
  'LICENSE.orca', 'README.orca.md', '.github',
  'docs/requirements.md', 'docs/milestones/OT-desktop.md', 'docs/decisions.md',
  'docs/source-provenance.md'
].filter(existsSync)
git(['add', '--', ...paths])
const beforeCommit = git(['commit-tree', git(['write-tree'])], 'Source snapshot before upstream review\n')
const accountEvidence = path.join(evidence, '../2026-11-29-codex-account-add')
const accountFiles = Object.keys(JSON.parse(readFileSync(path.join(accountEvidence, 'source-changes.json'), 'utf8')))
for (const file of accountFiles) {
  const before = path.join(root, '.dravion/codex-account-add/before', file)
  if (existsSync(before)) {
    const object = git(['hash-object', '-w', '--stdin'], readFileSync(before))
    git(['update-index', '--add', '--cacheinfo', `100644,${object},${file}`])
  } else {
    git(['update-index', '--force-remove', '--', file])
  }
}
const base = git(['commit-tree', git(['write-tree'])], 'Baseline including unfinished account repair\n')
git(['update-ref', 'HEAD', base])
git(['read-tree', beforeCommit])
const ignored = git(['ls-files', '--others', '--exclude-standard', '-z']).split('\0').filter(Boolean)
writeFileSync(path.join(gitDir, 'info/exclude'),
  `${ignored.map((file) => `/${file.replace(/[*?[\]\\]/g, '\\$&')}`).join('\n')}\n/docs/reports/\n`)
assert.equal(hash(readFileSync('.git/index')), realIndexSha256)
const record = { root, taskDirectory, gitDir, base, beforeCommit, accountFiles, realIndexSha256, startedAt: new Date().toISOString() }
writeFileSync(path.join(evidence, 'release-state.json'), `${JSON.stringify(record, null, 2)}\n`, { flag: 'wx' })
console.log(JSON.stringify(record))
