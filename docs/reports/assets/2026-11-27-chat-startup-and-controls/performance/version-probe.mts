import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { performance } from 'node:perf_hooks'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(process.argv[2] ?? process.cwd())
const source = (path: string) => import(pathToFileURL(resolve(root, path)).href)
const { readAgentCliVersion } = await source('src/main/agent-launch/preflight/agent-cli-version-probe.ts')
const { createStructuredLaunchVersionReader } = await source('src/main/runtime/agent-session/launch/structured-agent-launch-version.ts')
const { retireAtRestCommandContext } = await source('src/main/native-chat/agent-session-wire/options/at-rest-command-context.ts')
const rows = []

for (const agent of ['claude', 'codex']) {
  const input = { program: `/opt/homebrew/bin/${agent}`, cwd: root, env: { ...process.env } }
  let probes = 0
  const read = createStructuredLaunchVersionReader(async (launch: unknown) => {
    probes++
    return readAgentCliVersion(launch)
  })
  const samples = []
  for (let request = 0; request < 3; request++) {
    const start = performance.now()
    const result = await read(input)
    assert.ok(result.version)
    samples.push({ version: result.version, elapsedMs: Math.round(performance.now() - start) })
  }
  assert.equal(probes, 1)
  const sequentialProbes = probes
  retireAtRestCommandContext()
  const refreshed = await read(input)
  assert.ok(refreshed.version)
  assert.equal(probes, 2)

  let concurrentProbes = 0
  const concurrentRead = createStructuredLaunchVersionReader(async (launch: unknown) => {
    concurrentProbes++
    return readAgentCliVersion(launch)
  })
  const concurrentStart = performance.now()
  const concurrentVersions = await Promise.all(Array.from({ length: 3 }, () => concurrentRead(input)))
  const concurrentElapsedMs = Math.round(performance.now() - concurrentStart)
  assert.ok(concurrentVersions.every(result => result.version === samples[0].version))
  assert.equal(concurrentProbes, 1)
  rows.push({
    agent,
    requests: 3,
    probes: sequentialProbes,
    samples,
    probesAfterExplicitRefresh: probes,
    concurrent: { requests: 3, probes: concurrentProbes, version: concurrentVersions[0].version, elapsedMs: concurrentElapsedMs }
  })
}

const result = JSON.stringify({ phase: 'after', realModelCalls: 0, rows }, null, 2)
await writeFile('/private/tmp/dravion-response-version-after.json', result + '\n')
console.log(result)
