import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

const evidence = import.meta.dirname
const original = path.join(evidence, '../2026-11-29-project-context/verify-app.ts')
const generated = path.join(evidence, '.first-message-smoke.generated.ts')
let source = await readFile(original, 'utf8')
source = source
  .replace("from './project-context-fixture'", "from '../2026-11-29-project-context/project-context-fixture'")
  .replace("path.resolve('docs/reports/assets/2026-11-29-project-context')", `path.resolve(${JSON.stringify(evidence)})`)
  .replace("    await send(codex, '开始实现接口。')", "    const firstMessageStarted = performance.now()\n    await send(codex, '开始实现接口。')")
const marker = '    const source = await runtime.rpc<{ item: unknown }>'
assert.ok(source.includes(marker))
source = source.replace(marker, `    const firstMessageMethods = reports().flatMap((report) => report.methods ?? [])
    record.firstMessage = {
      elapsedThroughCompletedJournalMs: Math.round(performance.now() - firstMessageStarted),
      configurationReads: firstMessageMethods.filter((method) => method === 'config/read').length,
      methods: firstMessageMethods,
      provider: 'scripted process; no real network latency'
    }
    assert.equal(record.firstMessage.configurationReads, 1)
    await page!.screenshot({ path: path.join(evidence, 'packaged-first-message.png'), animations: 'disabled' })
${marker}`)
try {
  await writeFile(generated, source)
  process.exitCode = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--import', 'tsx', generated, ...process.argv.slice(2)], { stdio: 'inherit' })
    child.once('error', reject)
    child.once('exit', (code, signal) => signal ? reject(new Error(`Smoke exited on ${signal}`)) : resolve(code ?? 1))
  })
} finally {
  await rm(generated, { force: true })
}
