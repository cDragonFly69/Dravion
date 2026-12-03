import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { downloadVerifiedArchive } from '../../../../src/main/network/verified-archive-download.mjs'

const extensions = JSON.parse(await readFile('config/code-default-extensions.json', 'utf8'))
const extensionId = process.argv[4] ?? extensions[0].id
const manifest = extensions.find((extension) => extension.id === extensionId)
if (!manifest) {
  throw new Error(`Unknown default extension: ${extensionId}`)
}
const target = `${process.platform}-${process.arch}`
const asset = manifest.archives[target]
if (!asset) {
  throw new Error(`No pinned archive for ${target}`)
}
const destination = resolve(process.argv[2])
const receipt = resolve(process.argv[3])
await mkdir(dirname(receipt), { recursive: true })
const started = Date.now()
const result = {
  passed: false,
  extension: manifest.id,
  version: manifest.version,
  target,
  asset,
  destination,
  progress: [],
  startedUtc: new Date().toISOString()
}
let previous = -1
try {
  await downloadVerifiedArchive(asset, destination, {
    concurrency: 32,
    chunkBytes: 256 * 1024,
    signal: AbortSignal.timeout(1_200_000),
    onProgress: (received, total) => {
      const percent = Math.floor((received * 100) / total)
      if (percent !== previous) {
        previous = percent
        const progress = { percent, received, total, elapsedMs: Date.now() - started }
        result.progress.push(progress)
        console.log(JSON.stringify(progress))
      }
    }
  })
  result.passed = true
} catch (error) {
  result.error = String(error)
  process.exitCode = 1
} finally {
  result.elapsedMs = Date.now() - started
  await writeFile(receipt, `${JSON.stringify(result, null, 2)}\n`)
}
