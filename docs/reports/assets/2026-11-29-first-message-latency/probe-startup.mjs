import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { build } from 'esbuild'
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'

const root = process.cwd()
const evidence = import.meta.dirname
const temporary = path.join(root, '.dravion/first-message-latency/probe')
const source = 'src/main/codex/structured/session-lifecycle/codex-structured-session-start.performance.test.ts'
const fixture = (await readFile(source, 'utf8'))
  .split('// R97, 2026-11-27:')[0]
  .replace("import { expect, it } from 'vitest'\n", '')
const require = createRequire(import.meta.url)
const record = {
  boundary: 'Actual startup implementation with the shared scripted connection fixture; operation counts, not live provider latency.',
  before: [],
  after: []
}
await mkdir(temporary, { recursive: true })
try {
  const baseline = path.join(temporary, 'baseline')
  const fingerprints = JSON.parse(await readFile(path.join(evidence, 'source-changes.json'), 'utf8'))
  for (const [file, fingerprintsForFile] of Object.entries(fingerprints)) {
    const bytes = await readFile(path.join(root, file))
    assert.equal(createHash('sha256').update(bytes).digest('hex'), fingerprintsForFile.after, `Source changed since this recorded comparison: ${file}`)
    await mkdir(path.dirname(path.join(baseline, file)), { recursive: true })
    await copyFile(path.join(root, file), path.join(baseline, file))
  }
  execFileSync('patch', ['--reverse', '--batch', '-p1', '-d', baseline, '-i', path.join(evidence, 'source-changes.diff')], { stdio: 'pipe' })
  for (const [file, fingerprintsForFile] of Object.entries(fingerprints)) {
    assert.equal(createHash('sha256').update(await readFile(path.join(baseline, file))).digest('hex'), fingerprintsForFile.before)
  }
  for (const phase of ['before', 'after']) {
    const module = path.join(temporary, `${phase}.cjs`)
    await build({
      stdin: {
        contents: `${fixture}\nexport { openLegacyThread }\n`,
        resolveDir: path.dirname(path.join(root, source)),
        sourcefile: source,
        loader: 'ts'
      },
      outfile: module,
      bundle: true,
      platform: 'node',
      format: 'cjs',
      target: 'node24',
      packages: 'external',
      plugins: phase === 'before' ? [{
        name: 'pre-change-source',
        setup(builder) {
          builder.onLoad({ filter: /codex-(structured-session-start|configured-thread-provider|configured-launch-defaults)\.ts$/ }, async (args) => ({
            contents: await readFile(path.join(baseline, path.relative(root, args.path)), 'utf8'),
            loader: 'ts',
            resolveDir: path.dirname(args.path)
          }))
        }
      }] : []
    })
    const { openLegacyThread } = require(module)
    for (const provider of ['openai', ' custom ']) {
      const result = await openLegacyThread(false, { httpProvider: 'dravion_openai_https' }, provider)
      assert.equal(result.reads, phase === 'before' ? 2 : 1)
      assert.equal(result.threadProvider, provider === 'openai' ? 'dravion_openai_https' : provider)
      assert.deepEqual(result.applied, { model: 'model', effort: 'high', serviceTier: 'flex' })
      record[phase].push({ provider, ...result })
    }
  }
  record.passed = true
} finally {
  await rm(temporary, { recursive: true, force: true })
  await writeFile(path.join(evidence, 'startup-probe.json'), JSON.stringify(record, null, 2) + '\n')
}
console.log(JSON.stringify(record))
