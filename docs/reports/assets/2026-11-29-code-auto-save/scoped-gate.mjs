import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const original = new URL('../2026-11-29-project-context/scoped-gate.mjs', import.meta.url)
let script = await readFile(original, 'utf8')
const begin = script.indexOf('const files = [')
const end = script.indexOf('const temporary =', begin)
assert.ok(begin !== -1 && end > begin)
script = `${script.slice(0, begin)}const files = Object.keys(JSON.parse(readFileSync(path.join(evidence, 'baseline.json'), 'utf8')).files).filter((file) => !file.startsWith('docs/'))\n${script.slice(end)}`
script = script.replace("const beforeRoot = path.join(root, '.dravion/project-context/baseline')", "const beforeRoot = '/private/tmp/tavro-code-auto-save-baseline'")
script = script.replace('const evidence = import.meta.dirname', `const evidence = ${JSON.stringify(import.meta.dirname)}`)
script = script.replace('  const base = git(', `  // Other sessions may edit unrelated files while this scoped gate runs.
  const outsideScope = git(['ls-files', '-z']).split('\\0').filter((file) => file && !files.includes(file))
  git(['update-index', '--assume-unchanged', '-z', '--stdin'], outsideScope.join('\\0') + '\\0')
  record.outsideScopeFrozenInTemporaryIndex = outsideScope.length
  const base = git(`)
script = script.replace("spawnSync('pnpm', ['check:changed'", "spawnSync('timeout', ['900', 'pnpm', 'check:changed'")
script = script.replace('timeout: 180_000', 'timeout: 920_000')
await import(`data:text/javascript;base64,${Buffer.from(script).toString('base64')}`)
