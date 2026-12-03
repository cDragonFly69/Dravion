import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const directory = await mkdtemp(path.join(tmpdir(), 'tavro-official-brand-'))
const result = { timestamp: new Date().toISOString(), evidenceKind: 'Unauthenticated HTTP reads of official public sources parsed by production code; no inference request or supplier discovery.', passed: false, catalogs: [] }
try {
  const bundle = path.join(directory, 'parser.cjs')
  await build({ entryPoints: ['src/main/cc-switch/cc-switch-brand-catalogs.ts'], outfile: bundle, bundle: true, platform: 'node', format: 'cjs', logLevel: 'error' })
  const { officialBrandCatalogSource } = await import(pathToFileURL(bundle).href)
  for (const brand of ['google', 'deepseek', 'zhipu', 'kimi', 'minimax', 'qwen']) {
    const source = officialBrandCatalogSource(brand)
    const destination = path.join(directory, brand)
    const args = ['--silent', '--show-error', '--max-time', '25', '--max-filesize', '2097152', '--output', destination, '--write-out', '%{http_code} %{content_type}', '-H', 'Cache-Control: no-cache']
    if (new URL(source.url).hostname === 'api.github.com') args.push('-H', 'Accept: application/vnd.github.raw+json')
    args.push(source.url)
    const response = execFileSync('curl', args, { encoding: 'utf8', timeout: 30000 })
    assert.ok(response.startsWith('200 '), `${brand}: ${response}`)
    const body = await readFile(destination, 'utf8')
    const models = source.parse(body)
    assert.ok(models.length > 0)
    result.catalogs.push({ brand, url: source.url, response, sha256: createHash('sha256').update(body).digest('hex'), count: models.length, ids: models.map((model) => model.id) })
  }
  result.passed = true
} catch (error) {
  result.failure = String(error.stack ?? error)
  throw error
} finally {
  await writeFile(new URL('live-brand-catalogs.json', import.meta.url), `${JSON.stringify(result, null, 2)}\n`)
  await rm(directory, { recursive: true, force: true })
}
