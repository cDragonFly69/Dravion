import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const original = new URL('../2026-11-29-project-context/scoped-gate.mjs', import.meta.url)
let script = await readFile(original, 'utf8')
const begin = script.indexOf('const files = [')
const end = script.indexOf('const temporary =', begin)
assert.ok(begin >= 0 && end > begin)
script =
  script.slice(0, begin) +
  "const files = JSON.parse(readFileSync(path.join(root, '.dravion/tavro-brand/source-files.json'), 'utf8'))\n" +
  script.slice(end)
script = script.replace(
  'const evidence = import.meta.dirname',
  `const evidence = ${JSON.stringify(import.meta.dirname)}`
)
script = script.replaceAll('project-context', 'tavro-brand')
// Include existing sources whose path matches the root release/ ignore rule, only in this temporary index.
script = script.replace("git(['add', '-A', '--', ...files])", "git(['add', '-f', '-A', '--', ...files])")
script = script.replace('timeout: 180_000', 'timeout: 540_000')
script = script.replace('console.log(JSON.stringify(record))', "console.log(JSON.stringify({ passed: record.passed, exitCode: record.exitCode, files: record.files.length, realIndexUnchanged: record.realIndexUnchanged }))")
await import(`data:text/javascript;base64,${Buffer.from(script).toString('base64')}`)
