import { copyFileSync, existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import './collect-results.mjs'

const root = process.cwd()
const work = path.join(root, '.dravion/full-acceptance')
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-full-acceptance')
const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
const save = (file, data) =>
  writeFileSync(path.join(evidence, file), `${JSON.stringify(data, null, 2)}\n`)
const copy = (from, to) => {
  mkdirSync(path.dirname(path.join(evidence, to)), { recursive: true })
  copyFileSync(path.join(work, from), path.join(evidence, to))
}

const e2eCases = new Map()
const e2eRuns = []
for (const run of ['e2e-final', 'e2e-code-focus']) {
  const report = read(path.join(work, `${run}-result.json`))
  copy(`${run}-result.json`, `e2e/${run}.json`)
  e2eRuns.push({ run, ...report.stats })
  const visit = (suite) => {
    for (const spec of suite.specs ?? []) {
      const key = `${spec.file}\0${spec.title}`
      const attempts = spec.tests.flatMap((test) =>
        test.results.map((result) => ({
          run,
          status: result.status,
          durationMs: result.duration,
          ...(result.error ? { error: result.error.message } : {})
        }))
      )
      const previous = e2eCases.get(key)
      e2eCases.set(key, {
        file: spec.file,
        title: spec.title,
        final: attempts.at(-1).status,
        attempts: [...(previous?.attempts ?? []), ...attempts]
      })
    }
    for (const child of suite.suites ?? []) visit(child)
  }
  visit(report)
}
save('e2e-summary.json', {
  runs: e2eRuns,
  counts: Object.fromEntries(
    ['passed', 'failed', 'skipped'].map((status) => [
      status,
      [...e2eCases.values()].filter((test) => test.final === status).length
    ])
  ),
  cases: [...e2eCases.values()]
})

const suites = []
const addSuite = (name, source, boundary) => {
  const report = read(path.join(work, source))
  const cases = report.testResults.flatMap((file) =>
    file.assertionResults.map((test) => ({
      file: path.relative(root, file.name),
      name: test.fullName,
      status: test.status,
      failureMessages: test.failureMessages
    }))
  )
  const result = {
    name,
    boundary,
    success: report.success,
    total: report.numTotalTests,
    passed: report.numPassedTests,
    failed: report.numFailedTests,
    skipped: report.numPendingTests,
    cases
  }
  save(`suites/${name}.json`, result)
  suites.push({ ...result, cases: undefined, evidence: `suites/${name}.json` })
}
mkdirSync(path.join(evidence, 'suites'), { recursive: true })
addSuite(
  'mobile',
  'extra/mobile.json',
  'Shared mobile logic only; no physical phone or deployed service'
)
addSuite(
  'cross-version',
  'extra/cross-version.json',
  'Blocked: original Orca release Git tags are absent; no replacement baseline was fabricated'
)
for (const file of globSync(path.join(work, 'extra-cloud-final/*.json'))) {
  if (file.endsWith('/result.json')) continue
  const name = path.basename(file, '.json')
  const run = name === 'apps-relay-ingress' ? 'extra-ingress-final' : 'extra-cloud-final'
  addSuite(
    name,
    `${run}/${name}.json`,
    'Local protocol/unit tests; PostgreSQL-dependent cases require a test database'
  )
}
save('supplemental-suites.json', suites)

const gate = read(path.join(work, 'verify-final-gate/result.json'))
save('required-gate.json', {
  selectedFiles: gate.selectedFiles.length,
  elapsedMs: gate.records.reduce((sum, record) => sum + record.elapsedMs, 0),
  timeoutMs: gate.timeoutMs,
  records: gate.records.map(({ testFiles, ...record }) => ({
    ...record,
    testFiles: testFiles?.length
  }))
})
for (const filename of [
  'verify-final.log',
  'build-fixed.log',
  'build-cli.log',
  'cli-smoke.log',
  'lint-targeted-final.log',
  'lint-e2e-final.log',
  'native-lock-build.log'
])
  copy(filename, `logs/${filename}`)
for (const file of globSync(path.join(work, '*/result.json'))) {
  const report = read(file)
  if (report.scope && report.records)
    copy(path.relative(work, file), `unit-runs/${path.basename(path.dirname(file))}.json`)
}
copy('extra-code-runtime/result.json', 'suites/code-runtime.json')
copy('extra-code-runtime/code-runtime.log', 'logs/code-runtime.log')
copy('extra-cloud-final/apps-relay-ingress.log', 'logs/ingress-sandbox-failure.log')
copy('extra-ingress-final/apps-relay-ingress.log', 'logs/ingress-final.log')

const groups = [
  {
    prefix: 'ccSwitch',
    file: 'src/main/cc-switch/cc-switch-ipc.ts',
    pattern: /ipcMain\.handle\('ccSwitch:([^']+)'/g,
    status: 'ui-verified',
    proof: 'model-menu/ui-result.json'
  },
  {
    prefix: 'nativeChatTranslation',
    file: 'src/main/dravion-tools/translation/translation-ipc.ts',
    pattern: /handle\('([^']+)'/g,
    status: 'local-flow-verified',
    proof: 'data-flows-extended-verified/result.json'
  },
  {
    prefix: 'dravionTools',
    file: 'src/main/dravion-tools/dravion-tool-ipc.ts',
    pattern: /handle\('([^']+)'/g,
    status: 'local-flow-verified',
    proof: 'data-flows-extended-verified/result.json'
  },
  {
    prefix: 'codeServer',
    file: 'src/main/code-workbench/code-server-ipc.ts',
    pattern: /ipcMain\.handle\('codeServer:([^']+)'/g,
    status: 'ui-verified',
    proof: 'code-language-commands/verification/full-workbench.json'
  },
  {
    prefix: 'settings:managed-network',
    file: 'src/main/network/managed/network-settings-ipc.ts',
    pattern: /ipcMain\.handle\('settings:managed-network:([^']+)'/g,
    status: 'local-flow-verified',
    proof: 'network-controls-ui/ui-result.json'
  }
]
const methods = groups.flatMap((group) =>
  [...readFileSync(group.file, 'utf8').matchAll(group.pattern)].map((match) => {
    const name = match[1]
    let status = group.status
    let note =
      'Normal flow exercised with isolated data; this is not proof of every account or deployment.'
    if (['imageAccounts', 'imageJobs'].includes(name)) {
      status = 'empty-state-only'
      note = 'No authenticated image-generation account in the isolated profile.'
    }
    if (['imageStart', 'imageCancel', 'imageFile'].includes(name)) {
      status = 'not-live-verified'
      note = 'Image store/rotation unit tests do not prove these IPC paths or an actual generation.'
    }
    if (group.prefix === 'settings:managed-network' && name === 'connections') {
      status = 'intermittent-failure-open'
      note =
        'UI loopback sampling passed; one extended data-flow sample failed with an unrecognized system row. No silent retry or parser relaxation was added.'
    }
    return {
      method: `${group.prefix}:${name}`,
      source: group.file,
      status,
      evidence: group.proof,
      note
    }
  })
)
save('custom-ipc-inventory.json', { count: methods.length, methods })

const localUnits = read(path.join(evidence, 'unit-summary.json'))
const flows = [
  'data-flows-1',
  'data-flows-2',
  'data-flows-final',
  'data-flows-extended',
  'data-flows-extended-final',
  'data-flows-extended-verified'
]
save('acceptance-summary.json', {
  date: '2026-11-28',
  overall: 'incomplete',
  desktopUnits: {
    files: localUnits.collectedFiles,
    cases: localUnits.cases,
    counts: localUnits.counts,
    missing: localUnits.missing
  },
  e2e: read(path.join(evidence, 'e2e-summary.json')).counts,
  codeWorkbenchChecks: read(
    path.join(evidence, 'code-language-commands/verification/full-workbench.json')
  ).checks.length,
  cloud: {
    passed: suites
      .filter((suite) => suite.name !== 'mobile' && suite.name !== 'cross-version')
      .reduce((sum, suite) => sum + suite.passed, 0),
    skipped: suites
      .filter((suite) => suite.name !== 'mobile' && suite.name !== 'cross-version')
      .reduce((sum, suite) => sum + suite.skipped, 0)
  },
  mobile: suites.find((suite) => suite.name === 'mobile'),
  rpcInventoryCount: read(path.join(evidence, 'rpc-inventory.json')).count,
  customIpcCount: methods.length,
  dataFlows: flows
    .filter((run) => existsSync(path.join(evidence, run, 'result.json')))
    .map((run) => {
      const result = read(path.join(evidence, run, 'result.json'))
      return {
        run,
        passed: result.passed,
        steps: result.steps.map(({ name, status, error }) => ({ name, status, error }))
      }
    }),
  openItems: [
    'Codex xsj-1000 real chat did not succeed; the same source returned HTTP 403 to translation.',
    'One real system-network sample failed to parse; subsequent successful samples do not erase this failure.',
    'Official CLI subscriptions, every other API source, actual image generation, live PostgreSQL, remote hosts, external messaging and non-macOS devices are not fully accepted.',
    'Cross-version checks need original Orca release tags.',
    'The RPC inventory is not a claim that every one of its methods has a live acceptance flow.',
    'Code database browsing is not implemented/accepted by these tests.',
    'This is an isolated acceptance build, not a newly packaged or installed application.'
  ]
})
console.log(
  JSON.stringify({
    evidence,
    overall: 'incomplete',
    desktop: localUnits.counts,
    customIpc: methods.length
  })
)
