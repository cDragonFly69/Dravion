import { createHash } from 'node:crypto'
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { discoverUnitFiles } from '../../../../config/scripts/ci/unit-selection/dependency-graph/ci-unit-files.mjs'

const root = process.cwd()
const working = path.join(root, '.dravion/full-acceptance')
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-full-acceptance')
const runs = [
  'unit',
  'retry-first-batch',
  'retry-process',
  'retry-slot-fast',
  'retry-slot-99',
  'retry-slot-100',
  'retry-slot-101',
  'retry-slot-corrected',
  'fixes-tests',
  'verify-final-gate',
  'new-unit-files',
  'native-lock-final',
  'new-unit-files-2'
]
const files = new Map()
for (const run of runs) {
  for (const filename of globSync(path.join(working, run, 'unit-*.json'))) {
    const report = JSON.parse(readFileSync(filename, 'utf8'))
    for (const file of report.testResults ?? []) {
      const name = path.relative(root, file.name)
      const filtered = run === 'retry-process' || run.startsWith('retry-slot-')
      const cases = filtered ? (files.get(name) ?? new Map()) : new Map()
      const occurrences = new Map()
      for (const test of file.assertionResults) {
        const index = occurrences.get(test.fullName) ?? 0
        occurrences.set(test.fullName, index + 1)
        const key = `${test.fullName}\0${index}`
        if (filtered && ['pending', 'skipped', 'todo'].includes(test.status) && cases.has(key))
          continue
        cases.set(key, { name: test.fullName, status: test.status, durationMs: test.duration, run })
      }
      files.set(name, cases)
    }
  }
}
const selected = discoverUnitFiles(root)
const cases = [...files].flatMap(([file, tests]) =>
  [...tests.values()].map((test) => ({ file, ...test }))
)
const counts = Object.fromEntries(
  [...new Set(cases.map((test) => test.status))].map((status) => [
    status,
    cases.filter((test) => test.status === status).length
  ])
)
const missing = selected.filter((file) => !files.has(file))
const summary = {
  selectedFiles: selected.length,
  collectedFiles: files.size,
  cases: cases.length,
  counts,
  missing,
  failed: cases.filter((test) => test.status === 'failed'),
  skipped: cases.filter((test) => ['pending', 'skipped', 'todo'].includes(test.status))
}
writeFileSync(path.join(evidence, 'unit-summary.json'), JSON.stringify(summary, null, 2))
writeFileSync(path.join(evidence, 'unit-cases.json'), JSON.stringify(cases, null, 2))
writeFileSync(path.join(working, 'new-unit-files.json'), JSON.stringify(missing, null, 2))

const catalog = readFileSync(
  'src/shared/rpc-contract/rpc-params-catalog.generated.ts',
  'utf8'
).split('export const RPC_PARAMS_BY_METHOD')[1]
const methods = [...catalog.matchAll(/^  '([^']+)':/gm)].map((match) => match[1])
const tests = selected.map((file) => ({ file, text: readFileSync(file, 'utf8') }))
const live = JSON.parse(
  readFileSync(path.join(evidence, 'data-flows-final/result.json'), 'utf8')
).rpcMethods
const interfaces = methods.map((method) => ({
  method,
  testReferences: tests
    .filter(({ text }) => text.includes(`'${method}'`) || text.includes(`"${method}"`))
    .map(({ file }) => file),
  observedInDataFlow: live.includes(method)
}))
writeFileSync(
  path.join(evidence, 'rpc-inventory.json'),
  JSON.stringify(
    {
      note: 'A literal reference is not an end-to-end acceptance result. observedInDataFlow covers only the recorded supplemental data flow runner; other UI flows have separate evidence.',
      count: methods.length,
      methods: interfaces
    },
    null,
    2
  )
)
const products = [
  'src/main/dravion-tools/translation/translation-stream.ts',
  'src/main/native-chat/agent-session-wire/options/structured-agent-session-catalog-reads.ts'
]
writeFileSync(
  path.join(evidence, 'source-manifest.json'),
  JSON.stringify(
    Object.fromEntries(
      products.map((file) => [file, createHash('sha256').update(readFileSync(file)).digest('hex')])
    ),
    null,
    2
  )
)
console.log(
  JSON.stringify({ ...summary, skipped: summary.skipped.length, methods: methods.length })
)
