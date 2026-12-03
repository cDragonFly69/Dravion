import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { extractFile } from '@electron/asar'

const root = process.cwd()
const archive = path.join(process.argv[2], 'Contents/Resources/app.asar')
const files = [
  'out/cli/projects/project-context.js',
  'out/cli/projects/project.js',
  'out/cli/specs/project.js',
  'out/shared/project-context/project-context-contract.js'
]
const record = { passed: false, files: {} }
try {
  for (const file of files) {
    const built = readFileSync(path.join(root, file))
    assert.deepEqual(extractFile(archive, file), built, `Stale CLI resource: ${file}`)
    record.files[file] = createHash('sha256').update(built).digest('hex')
  }
  record.passed = true
} finally {
  writeFileSync(
    path.join(import.meta.dirname, 'cli-package-result.json'),
    JSON.stringify(record, null, 2) + '\n'
  )
}
console.log(JSON.stringify(record))
