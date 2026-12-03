import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

let script = await readFile(
  new URL('../2026-11-29-project-context/scoped-gate.mjs', import.meta.url),
  'utf8'
)
const begin = script.indexOf('const files = [')
const end = script.indexOf('const temporary =', begin)
assert.ok(begin !== -1 && end > begin)
script = `${script.slice(0, begin)}const files = JSON.parse(readFileSync(path.join(root, '.dravion/antigravity-google-sign-in/source-files.json'), 'utf8'))\n${script.slice(end)}`
script = script.replace(
  'const evidence = import.meta.dirname',
  `const evidence = ${JSON.stringify(import.meta.dirname)}`
)
script = script.replaceAll('project-context', 'antigravity-google-sign-in')
script = script.replace(
  "assert.deepEqual(git(['diff', '--name-only', base]).split('\\n').sort(), [...files].sort())",
  "record.actualFiles = git(['diff', '--no-renames', '--name-only', base]).split('\\n').sort(); assert.deepEqual(record.actualFiles, [...files].sort())"
)
script = script.replace(
  "spawnSync('pnpm', ['check:changed'",
  "spawnSync('timeout', ['900', 'pnpm', 'check:changed'"
)
script = script.replace("'--timeout=900'", "'--timeout=1'")
await import(`data:text/javascript;base64,${Buffer.from(script).toString('base64')}`)
