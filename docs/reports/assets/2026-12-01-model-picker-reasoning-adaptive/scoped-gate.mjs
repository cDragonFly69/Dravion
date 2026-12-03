import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const evidence = import.meta.dirname
const baselineRoot = path.join(root, '.dravion/effort-slider-component/baseline')
const files = [
  ...new Set([
    ...JSON.parse(
      readFileSync(path.join(root, '.dravion/effort-slider-component/source-files.json'), 'utf8')
    ),
    'src/main/cc-switch/cc-switch-model-catalog.ts',
    'src/main/cc-switch/cc-switch-model-catalog.test.ts',
    'src/main/cc-switch/cc-switch-settings.test.ts',
    'src/renderer/src/components/native-chat/session/options/controls/use-native-chat-model-effort.ts'
  ])
].sort()
const temporary = mkdtempSync('/private/tmp/tavro-effort-adaptive-gate-')
const gitDir = path.join(temporary, 'gate.git')
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const realIndexPath = path.join(root, '.git/index')
const originalIndex = hash(readFileSync(realIndexPath))
const record = {
  files,
  realIndexSha256Before: originalIndex,
  command: 'timeout 900 pnpm check:changed --base=<isolated-baseline>',
  passed: false
}

try {
  execFileSync('git', ['init', '--bare', '--initial-branch=verification', gitDir], {
    stdio: 'pipe'
  })
  const pathEntries = [
    path.join(root, '.dravion/orca-toolchain/node_modules/node/bin'),
    path.join(root, '.dravion/orca-toolchain/node_modules/.bin'),
    path.join(root, 'node_modules/.bin'),
    process.env.PATH ?? ''
  ]
  const env = {
    ...process.env,
    PATH: pathEntries.join(path.delimiter),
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

  record.node = execFileSync('node', ['--version'], { cwd: root, env, encoding: 'utf8' }).trim()
  record.pnpm = execFileSync('pnpm', ['--version'], { cwd: root, env, encoding: 'utf8' }).trim()
  mkdirSync(path.join(gitDir, 'info'), { recursive: true })
  writeFileSync(path.join(gitDir, 'info/exclude'), '')
  git([
    'add',
    '-A',
    '--',
    ...[
      'src',
      'config',
      'tests',
      'native',
      'cloud',
      'mobile',
      'scripts',
      'resources',
      '.github',
      '.gitignore',
      '.oxlintrc.json',
      '.oxfmtrc.json',
      'package.json',
      'pnpm-lock.yaml',
      'pnpm-workspace.yaml',
      'tsconfig.json',
      'electron.vite.config.ts',
      'docs/requirements.md',
      'docs/decisions.md',
      'docs/milestones/OT-desktop.md',
      'docs/source-provenance.md'
    ].filter((file) => existsSync(path.join(root, file)))
  ])

  for (const file of files) {
    const before = path.join(baselineRoot, file)
    if (existsSync(before)) {
      const object = git(['hash-object', '-w', '--stdin'], readFileSync(before))
      git(['update-index', '--add', '--cacheinfo', `100644,${object},${file}`])
    } else {
      git(['update-index', '--force-remove', '--', file])
    }
  }

  const base = git(['commit-tree', git(['write-tree'])], 'Verification baseline before adaptive effort\n')
  git(['update-ref', 'HEAD', base])
  git(['add', '-A', '--', ...files])
  const untracked = git(['ls-files', '--others', '--exclude-standard', '-z'])
    .split('\0')
    .filter(Boolean)
  writeFileSync(
    path.join(gitDir, 'info/exclude'),
    `${untracked.map((file) => `/${file.replace(/[*?[\]\\]/g, '\\$&')}`).join('\n')}\n/docs/reports/\n`
  )

  record.baseline = base
  record.actualFiles = git(['diff', '--no-renames', '--name-only', base]).split('\n').sort()
  assert.deepEqual(record.actualFiles, files)

  const result = spawnSync(
    'timeout',
    ['900', 'pnpm', 'check:changed', `--base=${base}`],
    {
      cwd: root,
      env,
      encoding: 'utf8',
      maxBuffer: 24 * 1024 * 1024,
      timeout: 920_000
    }
  )
  writeFileSync(
    path.join(evidence, 'scoped-gate-output.txt'),
    `${result.stdout ?? ''}${result.stderr ?? ''}`
  )
  record.exitCode = result.status
  record.error = result.error?.message
  record.passed = result.status === 0
  process.exitCode = result.status ?? 1
} finally {
  record.realIndexUnchanged = hash(readFileSync(realIndexPath)) === originalIndex
  rmSync(temporary, { recursive: true, force: true })
  record.temporaryRemoved = !existsSync(temporary)
  writeFileSync(
    path.join(evidence, 'scoped-gate-result.json'),
    JSON.stringify(record, null, 2) + '\n'
  )
  assert.equal(record.realIndexUnchanged, true)
  console.log(JSON.stringify(record))
}
