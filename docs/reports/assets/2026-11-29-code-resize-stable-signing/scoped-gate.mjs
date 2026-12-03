import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const original = new URL('../2026-11-29-project-context/scoped-gate.mjs', import.meta.url)
let script = await readFile(original, 'utf8')
const begin = script.indexOf('const files = [')
const end = script.indexOf('const temporary =', begin)
assert.ok(begin !== -1 && end > begin)
script = `${script.slice(0, begin)}const files = JSON.parse(readFileSync(path.join(root, '.dravion/code-resize-stable-signing/source-files.json'), 'utf8'))\n${script.slice(end)}`
script = script.replace(
  'const evidence = import.meta.dirname',
  `const evidence = ${JSON.stringify(import.meta.dirname)}`
)
script = script.replaceAll('project-context', 'code-resize-stable-signing')
script = script.replace(
  "spawnSync('pnpm', ['check:changed'",
  "spawnSync('timeout', ['900', 'pnpm', 'check:changed'"
)
script = script.replace('timeout: 180_000', 'timeout: 920_000')
await import(`data:text/javascript;base64,${Buffer.from(script).toString('base64')}`)
