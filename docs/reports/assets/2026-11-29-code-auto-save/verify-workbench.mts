import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const previous = new URL('../2026-11-29-code-save-state/verify-workbench.mts', import.meta.url)
let script = await readFile(previous, 'utf8')
assert.ok(script.includes('./verify-save-flow.ts'))
script = script.replace('./verify-save-flow.ts', './verify-auto-save.ts')
script = script.replaceAll('verifySaveFlow', 'verifyAutoSaveFlow')
script = script.replaceAll('record.saveFlow', 'record.autoSaveFlow')
script = script.replaceAll('import.meta.url', JSON.stringify(import.meta.url))
script = script.replace(
  "import.meta.resolve('@stablyai/playwright-test')",
  JSON.stringify(import.meta.resolve('@stablyai/playwright-test'))
)
script = script.replace(
  "import('esbuild')",
  `import(${JSON.stringify(import.meta.resolve('esbuild'))})`
)
const { transform } = await import('esbuild')
const built = await transform(script, { loader: 'ts', format: 'esm', target: 'node24' })
await import(`data:text/javascript;base64,${Buffer.from(built.code).toString('base64')}`)
