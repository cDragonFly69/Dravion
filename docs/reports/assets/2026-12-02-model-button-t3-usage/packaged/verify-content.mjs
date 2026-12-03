import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { extractFile, listPackage } from '@electron/asar'

const [bundle, receiptPath] = process.argv.slice(2)
assert.ok(bundle, 'Supply a Tavro.app path and optionally a saved content receipt.')
const archive = path.join(bundle, 'Contents/Resources/app.asar')
const entries = listPackage(archive).map((entry) =>
  entry.replace(/^[/\\]/, '').replaceAll('\\', '/')
)
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')
const checks = [
  [/^out\/main\/index\.js$/],
  [/^out\/main\/journal-sql-worker-entry\.js$/, 'return-refused', 'prior.request_failure=1'],
  [/^out\/preload\/index\.js$/],
  [/^out\/renderer\/index\.html$/],
  [
    /^out\/renderer\/assets\/NativeChatComposer-[\w-]+\.js$/,
    'data-model-picked',
    'data-model-trigger-name'
  ],
  [/^out\/renderer\/assets\/client-[\w-]+\.css$/, '--model-trigger-glow'],
  [/^out\/renderer\/assets\/Settings-[\w-]+\.js$/, 't3-usage-overview', 't3Usage.knownSubtotal'],
  [
    /^out\/main\/chunks\/structured-agent-session-host-assembly-[\w-]+\.js$/,
    'Codex did not apply the selected API provider'
  ],
  [/^resources\/licenses\/t3-code\/LICENSE$/, 'MIT License'],
  [/^NOTICE$/, 'T3 Code']
]
const saved = receiptPath && JSON.parse(readFileSync(receiptPath, 'utf8'))
const files = {}
for (const [pattern, ...markers] of checks) {
  const matches = entries.filter((file) => pattern.test(file))
  assert.equal(matches.length, 1, `Expected one package entry matching ${pattern}`)
  const file = matches[0]
  const bytes = extractFile(archive, file)
  for (const marker of markers) assert.ok(bytes.includes(marker), `Missing ${marker} in ${file}`)
  files[file] = sha256(bytes)
  assert.equal(files[file], saved ? saved.files[file] : sha256(readFileSync(file)), file)
}
const receipt = { appAsarSha256: sha256(readFileSync(archive)), files }
if (saved) assert.deepEqual(receipt, saved)
console.log(JSON.stringify(receipt, null, 2))
