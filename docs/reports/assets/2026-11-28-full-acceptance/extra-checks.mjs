import { globSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { runProcess } from '@orca/process-host'

const root = process.cwd()
const evidence = path.join(
  root,
  '.dravion/full-acceptance',
  process.env.DRAVION_ACCEPTANCE_RUN ?? 'extra'
)
mkdirSync(evidence, { recursive: true })
const env = Object.fromEntries(
  ['PATH', 'HOME', 'TMPDIR', 'USER', 'LANG']
    .filter((key) => process.env[key])
    .map((key) => [key, process.env[key]])
)
Object.assign(env, {
  ORCA_BACKGROUND_LAUNCH: '1',
  ORCA_PNPM_GLOBAL_VIRTUAL_STORE: '0',
  PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN: 'false'
})
const checks = [
  {
    name: 'code-runtime',
    args: ['--test', '--test-concurrency=1', ...globSync('scripts/code-workbench/*.test.mjs')]
  },
  {
    name: 'mobile',
    args: [
      'node_modules/vitest/vitest.mjs',
      'run',
      '--config=mobile/vitest.config.ts',
      '--maxWorkers=2',
      '--reporter=json',
      `--outputFile=${evidence}/mobile.json`
    ]
  },
  {
    name: 'cross-version',
    args: [
      'config/scripts/test-runtime/execution-policy/run-vitest.mjs',
      'run',
      'tests/e2e/cross-version-wire',
      '--config=config/vitest.config.ts',
      '--maxWorkers=2',
      '--reporter=json',
      `--outputFile=${evidence}/cross-version.json`
    ]
  },
  ...[
    'apps/push',
    'apps/relay',
    'apps/relay-edge',
    'apps/connector-wake',
    'apps/relay-ingress',
    'packages/cloud-database',
    'packages/connector-contract',
    'packages/postgres-schema',
    'packages/push-contract',
    'packages/relay-contract'
  ].map((entry) => ({
    name: entry.replaceAll('/', '-'),
    cwd: path.join(root, 'cloud', entry),
    args: [
      path.join(root, 'node_modules/vitest/vitest.mjs'),
      'run',
      '--maxWorkers=2',
      '--reporter=json',
      `--outputFile=${evidence}/${entry.replaceAll('/', '-')}.json`
    ]
  }))
]
const records = []
for (const check of checks.filter(
  (check) => process.argv.length < 3 || process.argv.slice(2).includes(check.name)
)) {
  const started = performance.now()
  const result = await runProcess(
    {
      program: process.execPath,
      args: check.args,
      cwd: check.cwd ?? root,
      env,
      timeoutMs: 60_000,
      terminationBarrier: 'wait-for-posix-group'
    },
    'tail'
  )
  writeFileSync(path.join(evidence, `${check.name}.log`), result.stdout + result.stderr)
  records.push({
    ...check,
    exitCode: result.code,
    timedOut: result.timedOut,
    elapsedMs: Math.round(performance.now() - started)
  })
  writeFileSync(path.join(evidence, 'result.json'), JSON.stringify(records, null, 2))
  console.log(check.name, result.code, result.timedOut ? 'timeout' : '')
}
process.exitCode = records.some((row) => row.exitCode !== 0) ? 1 : 0
