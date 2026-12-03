import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = process.cwd()
const require = createRequire(join(repo, 'package.json'))
const { build } = require('esbuild')
const entryPath = process.argv[2] ?? fileURLToPath(new URL('./benchmark.mts', import.meta.url))
const outfile = process.argv[3] ?? '/private/tmp/dravion-usage-readonly-benchmark.cjs'
const beforeRoot = process.argv[4] ? resolve(process.argv[4]) : undefined

await build({
  stdin: { contents: await readFile(entryPath, 'utf8'), loader: 'ts', resolveDir: repo,
    sourcefile: 'dravion-usage-readonly-entry.mts' },
  bundle: true, platform: 'node', target: 'node24', format: 'cjs', outfile,
  logLevel: 'silent',
  plugins: [{ name: 'readonly-cached-source-discovery', setup(plugin) {
    if (beforeRoot) {
      plugin.onLoad({ filter: /src\/main\/(?:codex-usage|claude-usage)\/scanner\.ts$/ }, async (args) => ({
        contents: await readFile(join(beforeRoot, args.path.slice(repo.length + 1)), 'utf8'),
        loader: 'ts', resolveDir: dirname(args.path)
      }))
      plugin.onResolve({ filter: /usage-scan-pacing$/ }, () => ({
        path: join(beforeRoot, 'src/main/usage/source-input/usage-scan-pacing.ts')
      }))
    }
    plugin.onResolve({ filter: /(?:codex-session-file-discovery|transcript-file-discovery)$/ }, (args) => {
      if (!args.importer.endsWith('/scanner.ts')) return
      return { path: args.path, namespace: 'readonly-discovery' }
    })
    plugin.onLoad({ filter: /.*/, namespace: 'readonly-discovery' }, () => ({
      contents: `
        export async function listCodexSessionFiles() { return [...globalThis.__usageAuditFiles] }
        export async function listClaudeTranscriptFiles() { return [...globalThis.__usageAuditFiles] }
        export function getLegacySourceSkipBytesByPath() { return new Map() }
        export async function yieldToEventLoop() { await new Promise(resolve => setImmediate(resolve)) }
      `, loader: 'js'
    }))
  }}]
})
console.log(JSON.stringify({ stage: 'build', output: outfile, entry: entryPath,
  scanners: beforeRoot ? 'before-source-with-pacing' : 'current-source-without-pacing' }))
