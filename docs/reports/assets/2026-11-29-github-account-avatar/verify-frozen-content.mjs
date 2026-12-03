import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { extractFile, listPackage } from '@electron/asar'

const app = path.resolve(process.argv[2])
const archive = path.join(app, 'Contents/Resources/app.asar')
const files = new Set(listPackage(archive).map(file => file.replace(/^\//, '')))
const runtimeFiles = [...files].filter(file => /^(?:out\/(?:main|preload)|resources\/licenses\/openmausbot)\/.+\.(?:js|cjs|json|md|txt)$/.test(file))
const hashes = {}
let references = 0
const missing = []
for (const file of runtimeFiles) {
  const bytes = extractFile(archive, file)
  hashes[file] = createHash('sha256').update(bytes).digest('hex')
  if (!file.endsWith('.js')) continue
  for (const match of bytes.toString().matchAll(/\b(?:require|import)\(\s*(['"`])(\.{1,2}\/[^'"`\n]+)\1\s*\)/g)) {
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), match[2]))
    if (!resolved.startsWith('out/main/') && !resolved.startsWith('out/preload/')) continue
    references++
    if (![resolved, `${resolved}.js`, `${resolved}.json`, `${resolved}/index.js`].some(candidate => files.has(candidate))) missing.push({ file, reference: match[2] })
  }
}
assert.equal(runtimeFiles.length > 0, true)
assert.deepEqual(missing, [])
const record = {
  passed: true,
  packagedRuntimeFiles: runtimeFiles.length,
  resolvedStaticRuntimeReferences: references,
  currentWorkspaceRuntimeMatches: extractFile(archive, 'out/main/main-runtime.js').equals(readFileSync('out/main/main-runtime.js')),
  scope: 'Frozen signed package import closure and file fingerprints; current out/main was rebuilt by another session after packaging, so it is not used as an expected-byte baseline.',
  hashes
}
writeFileSync(path.join(import.meta.dirname, 'frozen-content.json'), JSON.stringify(record, null, 2) + '\n')
console.log(JSON.stringify({ ...record, hashes: undefined }))
