import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const original = new URL('../2026-11-29-project-context/scoped-gate.mjs', import.meta.url)
let script = await readFile(original, 'utf8')
const begin = script.indexOf('const files = [')
const end = script.indexOf('const temporary =', begin)
assert.ok(begin >= 0 && end > begin)
script = script.slice(0, begin) +
  "const files = JSON.parse(readFileSync(path.join(root, '.dravion/first-message-latency/source-files.json'), 'utf8'))\n" +
  script.slice(end)
script = script
  .replace('const evidence = import.meta.dirname', `const evidence = ${JSON.stringify(import.meta.dirname)}`)
  .replaceAll('project-context', 'first-message-latency')
  .replace('before project context', 'before first message latency changes')
await import(`data:text/javascript;base64,${Buffer.from(script).toString('base64')}`)
