import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { extractFile, listPackage } from '@electron/asar'

const [app, expectedReceipt] = process.argv.slice(2)
assert.ok(app, 'Supply a Tavro.app path and optionally the packaged content receipt.')
const archive = path.join(app, 'Contents', 'Resources', 'app.asar')
const paths = listPackage(archive).map((file) => file.replace(/^[/\\]/, '').replaceAll('\\', '/'))
const sha256 = (data) => createHash('sha256').update(data).digest('hex')
const entries = [
  [/^out\/renderer\/assets\/bot-item-open-[\w-]+\.js$/, 'native-chat-link-destination'],
  [/^out\/renderer\/assets\/NativeChatComposer-[\w-]+\.js$/, 'data-model-picked'],
  [/^out\/main\/chunks\/journal-domain-import-rows-[\w-]+\.js$/, 'legacy_model_pick_receipts_checked'],
  [/^out\/renderer\/assets\/client-[\w-]+\.css$/, '--model-trigger-glow'],
  [/^out\/renderer\/assets\/Settings-[\w-]+\.js$/, 't3-usage-overview'],
  [/^resources\/licenses\/t3-code\/LICENSE$/, 'MIT License']
]
const expected = expectedReceipt && JSON.parse(readFileSync(expectedReceipt, 'utf8'))
const files = {}
for (const [pattern, marker] of entries) {
  const matches = paths.filter((file) => pattern.test(file))
  assert.equal(matches.length, 1, String(pattern))
  const [name] = matches
  const data = extractFile(archive, name)
  assert.ok(data.includes(marker), name + ' must contain ' + marker)
  files[name] = sha256(data)
  assert.equal(files[name], expected ? expected.files[name] : sha256(readFileSync(name)), name)
}
const receipt = { asarSha256: sha256(readFileSync(archive)), files }
if (expected) assert.deepEqual(receipt, expected)
console.log(JSON.stringify(receipt, null, 2))
