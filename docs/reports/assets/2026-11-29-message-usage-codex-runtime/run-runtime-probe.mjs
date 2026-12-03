import { build } from 'esbuild'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'

const temporary = await mkdtemp(join(tmpdir(), 'dravion-runtime-module-'))
try {
  const module = join(temporary, 'runtime.mjs')
  await build({ entryPoints: ['src/main/codex/structured/launch/codex-runtime-model-config.ts'], outfile: module, bundle: true, platform: 'node', format: 'esm', target: 'node24' })
  const output = execFileSync('python3', [join(import.meta.dirname, 'probe-runtime.py'), '--module', module, ...process.argv.slice(2), '--output', join(import.meta.dirname, 'runtime-probe.json')], { encoding: 'utf8', timeout: 60000 })
  console.log(output.trim())
} finally {
  await rm(temporary, { recursive: true, force: true })
}
