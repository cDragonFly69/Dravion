import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { build } from 'esbuild'
import electron from 'electron'

const evidence = import.meta.dirname
const directory = await mkdtemp('/private/tmp/tavro-network-runtime-')
const profile = path.join(directory, 'profile')
await mkdir(profile)
let exitCode
try {
  const main = path.join(directory, 'main.cjs')
  await build({ entryPoints: [path.join(evidence, 'verify-network-runtime.ts')], outfile: main, bundle: true, platform: 'node', format: 'cjs', external: ['electron'], logLevel: 'silent' })
  const child = spawn(electron, ['--password-store=basic', '--use-mock-keychain', main], {
    env: { PATH: process.env.PATH, TMPDIR: directory, HOME: directory, TAVRO_BACKGROUND_LAUNCH: '1', NETWORK_FIXTURE_PROFILE: profile, NETWORK_FIXTURE_EVIDENCE: evidence },
    stdio: ['ignore', 'pipe', 'pipe']
  })
  let output = ''
  child.stdout.on('data', (chunk) => { output += chunk })
  child.stderr.on('data', (chunk) => { output += chunk })
  const timer = setTimeout(() => child.kill('SIGKILL'), 30_000)
  exitCode = await new Promise((resolve, reject) => {
    child.on('error', reject)
    child.on('exit', (code, signal) => resolve(signal ?? code))
  }).finally(() => clearTimeout(timer))
  await writeFile(path.join(evidence, 'network-runtime-process.txt'), output)
  assert.equal(exitCode, 0, output)
} finally {
  await rm(directory, { recursive: true, force: true })
  await writeFile(path.join(evidence, 'network-runtime-cleanup.json'), JSON.stringify({ exitCode, profileRemoved: true, timerCleared: true }) + '\n')
}
