import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import path from 'node:path'

const [name, seconds, command, ...args] = process.argv.slice(2)
if (!/^[a-z-]+$/.test(name) || !(Number(seconds) > 0) || !command) {
  throw new Error('Usage: run-check.mjs <name> <seconds> <command> [args]')
}
const started = performance.now()
const result = spawnSync('timeout', [seconds, command, ...args], {
  env: { ...process.env, ORCA_BACKGROUND_LAUNCH: '1' },
  encoding: 'utf8',
  maxBuffer: 32 * 1024 * 1024,
  timeout: (Number(seconds) + 2) * 1000
})
const record = {
  command: [command, ...args],
  exitCode: result.status,
  signal: result.signal,
  error: result.error?.message,
  durationMs: Math.round(performance.now() - started)
}
writeFileSync(
  path.join(import.meta.dirname, `${name}.txt`),
  `${result.stdout ?? ''}${result.stderr ?? ''}`
)
writeFileSync(
  path.join(import.meta.dirname, `${name}.json`),
  `${JSON.stringify(record, null, 2)}\n`
)
console.log(JSON.stringify(record))
process.exitCode = result.status ?? 1
