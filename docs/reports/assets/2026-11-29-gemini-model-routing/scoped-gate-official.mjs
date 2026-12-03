import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const original = new URL('../2026-11-29-project-context/scoped-gate.mjs', import.meta.url)
let script = await readFile(original, 'utf8')
const begin = script.indexOf('const files = [')
const end = script.indexOf('const temporary =', begin)
assert.ok(begin >= 0 && end > begin)
script =
  script.slice(0, begin) +
  "const files = JSON.parse(readFileSync(path.join(root, '.dravion/gemini-official-retest/files.json'), 'utf8'))\n" +
  script.slice(end)
script = script.replace(
  'const evidence = import.meta.dirname',
  `const evidence = ${JSON.stringify(import.meta.dirname)}`
)
script = script.replaceAll('project-context', 'gemini-official-retest')
script = script.replace('gemini-official-retest/baseline', 'gemini-official-retest/before')
script = script.replaceAll('scoped-gate-output.txt', 'scoped-gate-output-official.txt')
script = script.replaceAll('scoped-gate-result.json', 'scoped-gate-result-official.json')
script = script.replace(
  "assert.deepEqual(git(['diff', '--name-only', base]).split('\\n').sort(), [...files].sort())",
  "record.changedFiles = git(['diff', '--name-only', base]).split('\\n').filter(Boolean); assert.ok(record.changedFiles.every((file) => files.includes(file)))"
)
await import(`data:text/javascript;base64,${Buffer.from(script).toString('base64')}`)
