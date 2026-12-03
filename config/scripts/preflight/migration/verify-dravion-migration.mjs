import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { runProcess, runProcessSync } from '@tavro/process-host'
import { discoverUnitFiles } from '../../ci/unit-selection/dependency-graph/ci-unit-files.mjs'
import { selectImportingTests } from '../changed-checks/check-changed-direct-tests.mjs'
import { resolvePinnedBunExecutable } from '../../tool-invocation/pinned-bun-executable.mjs'

const root = path.resolve(import.meta.dirname, '../../../..')
const { values: options } = parseArgs({
  options: {
    'all-tests': { type: 'boolean', default: false },
    'keep-going': { type: 'boolean', default: false },
    'tests-file': { type: 'string' },
    'batch-size': { type: 'string', default: '20' },
    'unit-only': { type: 'boolean', default: false },
    'test-name-pattern': { type: 'string' },
    'evidence-dir': { type: 'string' }
  }
})
const timeoutMs = 60_000
const batchSize = Number(options['batch-size'])
if (!Number.isSafeInteger(batchSize) || batchSize < 1 || batchSize > 100) {
  throw new Error('--batch-size must be an integer between 1 and 100')
}
const evidence = path.resolve(root, options['evidence-dir'] ?? '.cache/migration-verification')
const manifest = JSON.parse(
  readFileSync(path.join(root, 'config/dravion-migration-sources.json'), 'utf8')
)
for (const file of manifest.files) {
  if (!statSync(path.join(root, file)).isFile()) {
    throw new Error(`Migration source is not a file: ${file}`)
  }
}
const unitFiles = discoverUnitFiles(root)
const importing = selectImportingTests(
  manifest.files,
  unitFiles.map((file) => [file, readFileSync(path.join(root, file), 'utf8')])
)
const requested = options['tests-file']
  ? JSON.parse(readFileSync(path.resolve(root, options['tests-file']), 'utf8'))
  : undefined
if (
  requested &&
  (!Array.isArray(requested) || requested.some((file) => !unitFiles.includes(file)))
) {
  throw new Error('--tests-file must contain an array of known unit test paths')
}
const selected =
  requested ??
  (options['all-tests']
    ? unitFiles
    : [
        ...new Set([...importing, ...unitFiles.filter((file) => manifest.files.includes(file))])
      ].sort())
if (selected.length === 0) {
  throw new Error('No migration tests were selected')
}
const bun = resolvePinnedBunExecutable(root, runProcessSync)
if (!bun) {
  throw new Error('Pinned Bun is missing; install workspace dependencies with pnpm install')
}
mkdirSync(evidence, { recursive: true })
const records = []
const env = { ...process.env, TAVRO_BACKGROUND_LAUNCH: '1' }
const controller = new AbortController()
process.once('SIGINT', () => controller.abort())
process.once('SIGTERM', () => controller.abort())

async function step(name, program, args, testFiles) {
  const started = performance.now()
  console.log(`[verify] ${name}`)
  const result = await runProcess(
    {
      program,
      args,
      cwd: root,
      env,
      timeoutMs,
      signal: controller.signal,
      terminationBarrier: 'wait-for-posix-group'
    },
    'tail'
  )
  const output = result.stdout + result.stderr
  writeFileSync(path.join(evidence, `${name}.txt`), output)
  records.push({
    name,
    program,
    args,
    ...(testFiles ? { testFiles } : {}),
    exitCode: result.code,
    timedOut: result.timedOut,
    elapsedMs: Math.round(performance.now() - started),
    summary: output
      .split('\n')
      .filter((line) => /Test Files|Tests\s|Duration|passed|error TS/.test(line))
  })
  writeFileSync(
    path.join(evidence, 'result.json'),
    `${JSON.stringify(
      {
        selectedFiles: selected,
        scope: requested
          ? 'selected-unit-tests'
          : options['all-tests']
            ? 'all-unit-tests'
            : 'migration-tests',
        timeoutMs,
        batchSize,
        records
      },
      null,
      2
    )}\n`
  )
  if (result.code !== 0 || result.timedOut || controller.signal.aborted) {
    if (testFiles && options['keep-going'] && !controller.signal.aborted) {
      console.error(`[verify] ${name} failed; see ${path.join(evidence, `${name}.txt`)}`)
      return
    }
    throw new Error(`${name} failed${result.timedOut ? ' (60 second timeout)' : ''}\n${output}`)
  }
}

if (!options['unit-only']) {
  await step('typecheck', process.execPath, [
    'config/scripts/typecheck/project-execution/run-typecheck-projects-in-parallel.mjs',
    '--project=config/tsconfig.node.json',
    '--project=config/tsconfig.tc.web.json',
    '--project=config/tsconfig.tc.cli.json',
    '--project=config/tsconfig.tc.bot-evals.json',
    '--checkers=4'
  ])
  await step('import-boundaries', bun, [
    'config/scripts/static-analysis/process-boundaries/check-import-boundaries.mjs'
  ])
  await step('native-runtime', process.execPath, [
    'config/scripts/native-build/node-addons/ensure-native-runtime.mjs',
    '--runtime=node'
  ])
}
for (let offset = 0; offset < selected.length; offset += batchSize) {
  const name = `unit-${Math.floor(offset / batchSize) + 1}`
  const files = selected.slice(offset, offset + batchSize)
  await step(
    name,
    process.execPath,
    [
      'config/scripts/test-runtime/execution-policy/run-vitest.mjs',
      'run',
      ...files,
      '--config',
      'config/vitest.config.ts',
      '--maxWorkers=2',
      ...(options['test-name-pattern'] ? ['--testNamePattern', options['test-name-pattern']] : []),
      '--reporter=default',
      '--reporter=json',
      `--outputFile.json=${path.join(evidence, `${name}.json`)}`
    ],
    files
  )
}
const failures = records.filter((record) => record.exitCode !== 0 || record.timedOut)
process.exitCode = failures.length > 0 ? 1 : 0
console.log(
  failures.length > 0
    ? `[verify] ${failures.length} failed batches; ${selected.length} test files selected (see ${evidence})`
    : options['unit-only']
      ? `[verify] Passed: ${selected.length} selected test files (typechecks not requested)`
      : `[verify] Passed: desktop typechecks, import boundaries and ${selected.length} test files`
)
