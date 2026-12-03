import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { extractFile } from '@electron/asar'

const root = process.cwd()
const archive = path.join(process.argv[2], 'Contents/Resources/app.asar')
const counts = {}
function verifyDirectory(relative) {
  let count = 0
  for (const entry of readdirSync(path.join(root, relative), { withFileTypes: true })) {
    const file = path.join(relative, entry.name)
    if (entry.isDirectory()) {
      count += verifyDirectory(file)
    } else if (
      entry.isFile() &&
      (!relative.startsWith('out/') || /\.(?:[cm]?js|json)$/.test(entry.name))
    ) {
      const original = readFileSync(path.join(root, file))
      assert.deepEqual(extractFile(archive, file), original, `Stale packaged file: ${file}`)
      count += 1
    }
  }
  return count
}
for (const directory of ['out/main', 'out/preload', 'resources/licenses/openmausbot']) {
  counts[directory] = verifyDirectory(directory)
  assert.ok(counts[directory] > 0)
}
console.log(JSON.stringify(counts))
