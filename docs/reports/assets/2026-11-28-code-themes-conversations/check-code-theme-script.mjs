import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { API } from 'typescript/unstable/sync'

const directory = import.meta.dirname
const root = path.resolve(directory, '../../../..')
const destination = path.resolve(
  process.argv[2] ?? path.join(directory, 'code-theme-script-verification.json')
)
assert.equal(existsSync(destination), false, `Refusing to overwrite evidence: ${destination}`)
const scripts = [
  'verify-code-themes-electron.ts',
  'code-theme-fixture.ts',
  'code-theme-processes.ts',
  'code-theme-scenario.ts',
  'code-theme-conversations.ts',
  'code-theme-native.ts',
  'code-theme-runtime.ts',
  'code-theme-online.ts'
].map((file) => path.join(directory, file))
const files = [...scripts, import.meta.filename]
const checks = []
for (const [binary, arguments_] of [
  ['oxfmt', ['--check', ...files]],
  ['oxlint', files]
]) {
  const result = spawnSync(path.join(root, 'node_modules/.bin', binary), arguments_, {
    cwd: root,
    env: {
      ...process.env,
      PATH: `${path.dirname(process.execPath)}${path.delimiter}${process.env.PATH}`
    },
    encoding: 'utf8',
    timeout: 60_000
  })
  checks.push({
    command: [
      binary,
      ...arguments_.map((argument) =>
        path.isAbsolute(argument) ? path.relative(root, argument) : argument
      )
    ],
    exitCode: result.status,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}`,
    error: result.error?.message ?? null
  })
}
const config = path.join(root, 'config/tsconfig.code-theme-electron-virtual.json')
const virtual = JSON.stringify({
  extends: './tsconfig.e2e.json',
  files: [...scripts, path.join(root, 'src/renderer/src/env.d.ts')],
  include: [],
  exclude: [],
  compilerOptions: { noEmit: true, composite: false, incremental: false }
})
const api = new API({
  cwd: root,
  fs: {
    readFile: (file) => (file === config ? virtual : undefined),
    fileExists: (file) => (file === config ? true : undefined)
  }
})
let typecheck
try {
  const snapshot = api.updateSnapshot({ openProjects: [config] })
  const project = snapshot.getProject(config)
  assert.ok(project, 'Missing virtual typecheck project')
  typecheck = scripts.map((file) => ({
    file: path.relative(root, file),
    errors: [
      ...project.program.getSyntacticDiagnostics(file),
      ...project.program.getSemanticDiagnostics(file)
    ]
  }))
  snapshot.dispose()
} finally {
  api.close()
}
const passed =
  checks.every((check) => check.exitCode === 0 && !check.error) &&
  typecheck.every((file) => file.errors.length === 0)
const manifest = {
  checkedAt: new Date().toISOString(),
  node: process.version,
  passed,
  scope:
    'Static validation only. Targeted TypeScript diagnostics use real repository declarations; imported files are not separately checked.',
  electronExecuted: false,
  productBuilt: false,
  realModelRequests: 0,
  manifest: files.map((file) => ({
    path: path.relative(root, file),
    sha256: createHash('sha256').update(readFileSync(file)).digest('hex')
  })),
  checks,
  typecheck
}
writeFileSync(destination, `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' })
console.log(JSON.stringify(manifest, null, 2))
process.exitCode = passed ? 0 : 1
