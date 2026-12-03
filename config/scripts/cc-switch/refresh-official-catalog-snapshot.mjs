import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { build } from 'esbuild'

const run = promisify(execFile)
const directory = await mkdtemp(path.join(tmpdir(), 'tavro-official-snapshot-'))
const brands = [
  'openai',
  'anthropic',
  'xai',
  'google',
  'deepseek',
  'zhipu',
  'kimi',
  'minimax',
  'qwen'
]
const day = 24 * 60 * 60_000
try {
  const bundle = path.join(directory, 'catalog.cjs')
  await build({
    entryPoints: ['src/main/cc-switch/cc-switch-official-public-catalog.ts'],
    outfile: bundle,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    logLevel: 'error'
  })
  const { fetchOfficialCatalogRevision } = await import(pathToFileURL(bundle).href)
  let sequence = 0
  const send = async (url, init) => {
    const filename = path.join(directory, `response-${sequence++}`)
    const args = [
      '--silent',
      '--show-error',
      '--max-time',
      '15',
      '--max-filesize',
      '2097152',
      '--output',
      filename,
      '--write-out',
      '%{http_code}'
    ]
    for (const [key, value] of Object.entries(init.headers)) {
      args.push('-H', `${key}: ${value}`)
    }
    const { stdout } = await run('curl', [...args, url], { timeout: 20_000 })
    assert.equal(stdout, '200', `${url}: HTTP ${stdout}`)
    return new Response(await readFile(filename), { status: 200 })
  }
  const catalogs = {}
  const evidence = []
  for (const brand of brands) {
    const fetchedAt = Date.now()
    const revision = await fetchOfficialCatalogRevision(brand, send, undefined, fetchedAt)
    catalogs[brand] = { models: revision.models, error: null, nextCheckAt: fetchedAt + day }
    evidence.push({
      brand,
      fetchedAt,
      count: revision.models.length,
      documents: revision.documents.map(({ url, body }) => ({
        url,
        sha256: createHash('sha256').update(body).digest('hex')
      }))
    })
    console.log(`${brand}: ${revision.models.length}`)
  }
  const destination = 'src/shared/cc-switch/cc-switch-official-catalog-snapshot.generated.json'
  await writeFile(destination, `${JSON.stringify(catalogs, null, 2)}\n`)
  if (process.argv[2]) {
    await writeFile(process.argv[2], `${JSON.stringify(evidence, null, 2)}\n`)
  }
} finally {
  await rm(directory, { recursive: true, force: true })
}
