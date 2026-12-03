import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath, pathToFileURL } from 'node:url'

// Reproduce with: node <this file> [repository root] [Codex CLI executable].
// No turn/start: this checks protocol configuration, never a model response.
const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(process.argv[2] ?? join(here, '../../../../..'))
const executable = process.argv[3] ?? '/opt/homebrew/lib/node_modules/@openai/codex/node_modules/@openai/codex-darwin-arm64/vendor/aarch64-apple-darwin/bin/codex'
const output = join(here, 'codex-provider-smoke.json')
const report = {
  generatedAt: new Date().toISOString(),
  platform: process.platform,
  node: process.version,
  cli: executable,
  methods: [],
  cases: [],
  processes: [],
  sourceHashes: {},
  isolation: {
    inheritedEnvironment: false,
    homeAndCodexHomeAndCwd: 'fresh temporary directories',
    network: 'denied by macOS sandbox',
    realUserFiles: 'all /Users reads denied by macOS sandbox',
    credentials: 'none; synthetic providers require no authentication; native uses empty file auth store',
    allowedMethods: ['initialize', 'thread/start', 'thread/resume', 'thread/fork', 'config/read', 'thread/unsubscribe']
  },
  limitations: ['No turn/start or model request; this does not validate paid provider connectivity.']
}
const active = new Set()
let temporary
let rpcEvidence
const sha256 = (value) => createHash('sha256').update(value).digest('hex')
const wait = (ms) => new Promise((done) => setTimeout(done, ms))

function groupExists(pid) {
  try {
    process.kill(-pid, 0)
    return true
  } catch (error) {
    if (error.code === 'ESRCH') return false
    throw error
  }
}

async function stop(child) {
  child.stdin?.end()
  if (child.exitCode === null && child.signalCode === null) {
    await Promise.race([once(child, 'close'), wait(750)])
  }
  if (groupExists(child.pid)) process.kill(-child.pid, 'SIGTERM')
  await Promise.race([child.closed, wait(750)])
  if (groupExists(child.pid)) process.kill(-child.pid, 'SIGKILL')
  await child.closed
  for (let attempt = 0; attempt < 40 && groupExists(child.pid); attempt++) await wait(50)
  clearTimeout(child.deadline)
  active.delete(child)
  const proof = report.processes.find((entry) => entry.pid === child.pid)
  proof.exitCode = child.exitCode
  proof.signal = child.signalCode
  proof.groupAbsent = !groupExists(child.pid)
  proof.durationMs = Date.now() - proof.startedAt
  assert.equal(proof.groupAbsent, true, 'owned process group remains alive')
}

function start(args, env, cwd, profile) {
  const child = spawn('/usr/bin/sandbox-exec', ['-f', profile, executable, ...args], {
    env,
    cwd,
    stdio: ['pipe', 'pipe', 'pipe'],
    detached: true
  })
  child.closed = new Promise((done, fail) => {
    child.once('close', done)
    child.once('error', fail)
  })
  child.deadline = setTimeout(() => {
    if (groupExists(child.pid)) process.kill(-child.pid, 'SIGKILL')
  }, 55_000)
  active.add(child)
  report.processes.push({ pid: child.pid, args, startedAt: Date.now() })
  return child
}

function connection(child) {
  let sequence = 0
  const pending = new Map()
  const errors = []
  let stderr = ''
  child.stderr.on('data', (chunk) => { stderr = (stderr + chunk).slice(-8000) })
  const lines = createInterface({ input: child.stdout })
  lines.on('line', (line) => {
    let frame
    try { frame = JSON.parse(line) } catch (error) { errors.push(error.message); return }
    if (frame.method !== undefined) {
      if (frame.id !== undefined) errors.push(`Unexpected server request: ${frame.method}`)
      return
    }
    const request = pending.get(frame.id)
    if (!request) return
    pending.delete(frame.id)
    clearTimeout(request.timer)
    if (frame.error) {
      const error = Object.assign(new Error(frame.error.message), {
        name: 'CodexAppServerRequestError', method: request.method, code: frame.error.code
      })
      request.entry.error = { code: error.code, message: error.message }
      request.reject(error)
      return
    }
    const result = frame.result
    request.entry.result = {
      ...(result?.thread?.id ? { threadId: result.thread.id } : {}),
      ...(result?.model ? { model: result.model } : {}),
      ...(result?.modelProvider ? { modelProvider: result.modelProvider } : {}),
      ...(Object.hasOwn(result ?? {}, 'reasoningEffort') ? { reasoningEffort: result.reasoningEffort } : {}),
      ...(result?.config ? { configuredModelProvider: result.config.model_provider ?? null } : {})
    }
    request.resolve(result)
  })
  child.once('close', () => {
    for (const request of pending.values()) {
      clearTimeout(request.timer)
      request.reject(new Error(`Codex exited before ${request.method}; ${stderr}`))
    }
    pending.clear()
    lines.close()
  })
  return {
    request(method, params) {
      assert(report.isolation.allowedMethods.includes(method), `Forbidden method: ${method}`)
      const id = ++sequence
      const entry = { processId: child.pid, method, params }
      report.methods.push(entry)
      return new Promise((resolveRequest, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id)
          reject(new Error(`Timed out: ${method}; ${stderr}`))
        }, 10_000)
        pending.set(id, { resolve: resolveRequest, reject, timer, method, entry })
        child.stdin.write(`${JSON.stringify({ id, method, params })}\n`)
      })
    },
    initialized() { child.stdin.write(`${JSON.stringify({ method: 'initialized' })}\n`) },
    evidence() { return { errors, stderr } }
  }
}

try {
  try {
    const previous = JSON.parse(await readFile(output, 'utf8'))
    report.previousAttempts = [...(previous.previousAttempts ?? []), {
      generatedAt: previous.generatedAt, passed: previous.passed, failure: previous.failure,
      protocolErrors: previous.methods.filter((entry) => entry.error).map(({ method, error }) => ({ method, error })),
      cleaned: previous.cleaned
    }]
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  assert.equal(process.platform, 'darwin', 'this isolated smoke uses macOS sandbox-exec')
  temporary = await mkdtemp('/private/tmp/dravion-codex-provider-smoke-')
  const home = join(temporary, 'home')
  const codexHome = join(temporary, 'codex-home')
  const cwd = join(temporary, 'workspace')
  const tmp = join(temporary, 'tmp')
  await Promise.all([home, codexHome, cwd, tmp].map((path) => mkdir(path)))
  const env = {
    HOME: home, CODEX_HOME: codexHome, TMPDIR: tmp,
    XDG_CONFIG_HOME: join(home, '.config'), XDG_DATA_HOME: join(home, '.local/share'),
    XDG_CACHE_HOME: join(home, '.cache'), PATH: '/opt/homebrew/bin:/usr/bin:/bin',
    SHELL: '/bin/sh', LANG: 'en_US.UTF-8', TERM: 'dumb', NO_COLOR: '1',
    OPENAI_BASE_URL: 'https://native.synthetic.invalid/v1',
    ORCA_BACKGROUND_LAUNCH: '1', OTEL_SDK_DISABLED: 'true', DO_NOT_TRACK: '1'
  }
  const profile = join(temporary, 'isolation.sb')
  await writeFile(profile, `(version 1)\n(allow default)\n(deny network*)\n(deny file-read* (subpath "/Users"))\n(deny file-write*)\n(allow file-write* (subpath ${JSON.stringify(temporary)}) (literal "/dev/null"))\n`)
  const provider = (id) => `[model_providers.${id}]\nname = "Synthetic ${id}"\nbase_url = "https://${id}.synthetic.invalid/v1"\nwire_api = "responses"\nrequires_openai_auth = false\n`
  await writeFile(join(codexHome, 'config.toml'), [
    'model = "gpt-5.4"', 'cli_auth_credentials_store = "file"',
    'check_for_update_on_startup = false', 'project_root_markers = []',
    '[analytics]', 'enabled = false', '[feedback]', 'enabled = false',
    provider('synthetic_a'), provider('synthetic_b'), provider('orca_cc_switch')
  ].join('\n'))
  const sources = [
    'src/main/codex/structured/threads/codex-structured-thread-open.ts',
    'src/main/codex/structured/launch/codex-configured-launch-defaults.ts'
  ]
  for (const source of sources) report.sourceHashes[source] = sha256(await readFile(join(repo, source)))
  const require = createRequire(join(repo, 'package.json'))
  const build = await require('esbuild').build({
    stdin: { contents: sources.map((path) => `export * from ${JSON.stringify(`./${path}`)}`).join('\n'), resolveDir: repo, loader: 'ts' },
    bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'silent'
  })
  const bundle = join(temporary, 'actual-production-functions.mjs')
  await writeFile(bundle, build.outputFiles[0].contents)
  report.bundleHash = sha256(build.outputFiles[0].contents)
  const { openCodexThread, readCodexConfiguredLaunchDefaults } = await import(pathToFileURL(bundle))
  const versionChild = start(['--version'], env, cwd, profile)
  let version = ''
  let versionError = ''
  versionChild.stdout.on('data', (chunk) => { version += chunk })
  versionChild.stderr.on('data', (chunk) => { versionError += chunk })
  await versionChild.closed
  await stop(versionChild)
  report.cliVersion = version.trim()
  report.versionStderr = versionError.trim()
  assert.equal(versionChild.exitCode, 0, versionError)
  assert.match(version, /^codex-cli 0\.172\.0\s*$/)
  const child = start(['app-server'], env, cwd, profile)
  const rpc = connection(child)
  rpcEvidence = rpc.evidence
  await rpc.request('initialize', {
    clientInfo: { name: 'dravion_provider_protocol_smoke', version: '1.0.0' },
    capabilities: { experimentalApi: true }
  })
  rpc.initialized()
  const defaults = await readCodexConfiguredLaunchDefaults(rpc, 3000, cwd)
  assert.equal(defaults?.modelProvider, 'openai')
  report.cases.push({ name: 'native-default-config', passed: true, modelProvider: defaults.modelProvider })
  const base = { cwd, model: 'gpt-5.4', effort: 'medium', permissionPolicy: { approvalPolicy: 'never', sandbox: 'read-only' } }
  const first = await openCodexThread(rpc, { ...base, resumeThreadId: null, modelProvider: 'synthetic_a' }, 10_000)
  report.cases.push({ name: 'start-provider-a', passed: true, threadId: first.threadId })
  await assert.rejects(
    openCodexThread(rpc, { ...base, resumeThreadId: first.threadId, modelProvider: 'synthetic_b' }, 10_000),
    (error) => error.name === 'AgentSessionAcquisitionRefusal' && error.message === `no rollout found for thread id ${first.threadId}`
  )
  report.cases.push({ name: 'empty-thread-has-no-saved-rollout', passed: true, evidence: 'expected explicit refusal; no replacement or model call' })
  const replacement = await openCodexThread(rpc, {
    ...base, resumeThreadId: first.threadId, supersedeIfUnsaved: true, modelProvider: 'synthetic_b'
  }, 10_000)
  assert.notEqual(replacement.threadId, first.threadId)
  assert.equal(replacement.supersededThreadId, first.threadId)
  const replacementStart = report.methods.findLast((entry) => entry.method === 'thread/start')
  assert.equal(replacementStart.result.threadId, replacement.threadId)
  assert.equal(replacementStart.result.modelProvider, 'synthetic_b')
  report.cases.push({ name: 'unsaved-prewarm-provider-switch', passed: true,
    threadId: replacement.threadId, supersededThreadId: replacement.supersededThreadId,
    modelProvider: replacementStart.result.modelProvider, turnSent: false })
  await rpc.request('thread/unsubscribe', { threadId: first.threadId })
  await rpc.request('thread/unsubscribe', { threadId: replacement.threadId })
  report.protocolEvidence = rpc.evidence()
  assert.deepEqual(report.protocolEvidence.errors, [])
  await stop(child)
  const syntheticThreadId = randomUUID()
  const timestamp = new Date().toISOString()
  const day = timestamp.slice(0, 10).split('-')
  const sessionDirectory = join(codexHome, 'sessions', ...day)
  await mkdir(sessionDirectory, { recursive: true })
  const rollout = join(sessionDirectory, `rollout-${timestamp.slice(0, 19).replaceAll(':', '-')}-${syntheticThreadId}.jsonl`)
  const fixture = [
    { type: 'session_meta', payload: {
      id: syntheticThreadId, timestamp, cwd, originator: 'codex_cli_rs', cli_version: '0.172.0',
      source: 'cli', model_provider: 'orca_cc_switch', history_mode: 'legacy',
      base_instructions: { text: 'Synthetic local protocol smoke. No model call is permitted.' }
    } },
    { type: 'turn_context', payload: {
      cwd, approval_policy: 'never', sandbox_policy: { type: 'read-only' },
      model: 'gpt-5.4', effort: 'medium', summary: 'auto'
    } },
    { type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'Synthetic saved user message.' }] } },
    { type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'Synthetic saved assistant response.' }] } }
  ].map((item) => JSON.stringify({ timestamp, ...item })).join('\n') + '\n'
  await writeFile(rollout, fixture)
  report.syntheticHistory = { threadId: syntheticThreadId, initialHash: sha256(fixture), creation: 'four synthetic JSONL records; no model request' }
  const attempts = [
    { provider: 'orca_cc_switch', endpoint: 'route-a', expected: 'success' },
    { provider: 'orca_cc_switch', endpoint: 'route-b', expected: 'success' },
    { provider: 'synthetic_b', endpoint: null, expected: 'provider-change-refused' },
    { provider: defaults.modelProvider, endpoint: null, expected: 'provider-change-refused' }
  ]
  for (const attempt of attempts) {
    const modelProvider = attempt.provider
    if (attempt.endpoint) {
      const configPath = join(codexHome, 'config.toml')
      const config = (await readFile(configPath, 'utf8')).replace(
        /https:\/\/(?:orca_cc_switch|route-a|route-b)\.synthetic\.invalid\/v1/g,
        `https://${attempt.endpoint}.synthetic.invalid/v1`
      )
      await writeFile(configPath, config)
    }
    const resumedChild = start(['app-server'], env, cwd, profile)
    const resumedRpc = connection(resumedChild)
    rpcEvidence = resumedRpc.evidence
    await resumedRpc.request('initialize', {
      clientInfo: { name: 'dravion_provider_protocol_smoke', version: '1.0.0' },
      capabilities: { experimentalApi: true }
    })
    resumedRpc.initialized()
    if (attempt.expected === 'success') {
      const configuration = await resumedRpc.request('config/read', { cwd })
      assert.equal(configuration.config?.model_providers?.orca_cc_switch?.base_url, `https://${attempt.endpoint}.synthetic.invalid/v1`)
      const resumed = await openCodexThread(resumedRpc, { ...base, resumeThreadId: syntheticThreadId, modelProvider }, 10_000)
      assert.equal(resumed.threadId, syntheticThreadId)
      report.cases.push({ name: `saved-history-same-provider-${attempt.endpoint}`, passed: true, modelProvider, endpoint: `https://${attempt.endpoint}.synthetic.invalid/v1`, threadId: resumed.threadId, freshProcess: true })
      await resumedRpc.request('thread/unsubscribe', { threadId: syntheticThreadId })
    } else {
      await assert.rejects(
        openCodexThread(resumedRpc, { ...base, resumeThreadId: syntheticThreadId, modelProvider }, 10_000),
        (error) => error.name === 'CodexAppServerRequestError' && error.message.includes(`Cannot change this thread's model provider from \`orca_cc_switch\` to \`${modelProvider}\` on resume.`)
      )
      report.cases.push({ name: `saved-history-change-provider-${modelProvider}-refused`, passed: true, supported: false, freshProcess: true })
    }
    assert.deepEqual(resumedRpc.evidence().errors, [])
    await stop(resumedChild)
    const saved = await readFile(rollout, 'utf8')
    assert(saved.includes('Synthetic saved user message.'))
    assert(saved.includes('Synthetic saved assistant response.'))
  }
  const forkSourceId = randomUUID()
  const forkSourcePath = join(sessionDirectory, `rollout-${timestamp.slice(0, 19).replaceAll(':', '-')}-${forkSourceId}.jsonl`)
  const forkSource = fixture.replaceAll(syntheticThreadId, forkSourceId).replaceAll('orca_cc_switch', 'synthetic_a')
  await writeFile(forkSourcePath, forkSource)
  for (const modelProvider of ['synthetic_b', defaults.modelProvider]) {
    const forkChild = start(['app-server'], env, cwd, profile)
    const forkRpc = connection(forkChild)
    rpcEvidence = forkRpc.evidence
    await forkRpc.request('initialize', {
      clientInfo: { name: 'dravion_provider_protocol_smoke', version: '1.0.0' },
      capabilities: { experimentalApi: true }
    })
    forkRpc.initialized()
    const forked = await forkRpc.request('thread/fork', {
      threadId: forkSourceId, modelProvider, model: base.model, cwd,
      ...base.permissionPolicy, config: { model_reasoning_effort: base.effort }, excludeTurns: false
    })
    assert.equal(forked.modelProvider, modelProvider)
    assert(forked.thread?.id && forked.thread.id !== forkSourceId)
    await forkRpc.request('thread/unsubscribe', { threadId: forked.thread.id })
    assert.deepEqual(forkRpc.evidence().errors, [])
    await stop(forkChild)
    const files = await readdir(join(codexHome, 'sessions'), { recursive: true })
    const forkFile = files.find((file) => file.endsWith(`-${forked.thread.id}.jsonl`))
    assert(forkFile, 'fork did not persist its history')
    const saved = await readFile(join(codexHome, 'sessions', forkFile), 'utf8')
    assert(saved.includes('Synthetic saved user message.'))
    assert(saved.includes('Synthetic saved assistant response.'))
    assert.equal(await readFile(forkSourcePath, 'utf8'), forkSource)
    report.cases.push({ name: `fork-synthetic-a-to-${modelProvider}`, passed: true, scope: 'protocol-exploration', modelProvider,
      sourceThreadId: forkSourceId, forkThreadId: forked.thread.id, historyRetained: true, sourceBytesUnchanged: true })
  }
  report.passed = true
  report.providerChangeOnResumeSupported = false
  report.sameProviderEndpointChangeConfigurationAccepted = true
  report.providerChangeOnForkSupported = true
  report.limitations.push('Saved history is synthetic. Real account history and provider network connectivity were not used.')
  report.limitations.push('Fork cases are protocol exploration only; they do not establish an implemented automatic provider-switch fork flow.')
} catch (error) {
  report.passed = false
  report.failure = { name: error.name, message: error.message }
  process.exitCode = 1
} finally {
  if (rpcEvidence) report.protocolEvidence = rpcEvidence()
  for (const child of active) {
    try { await stop(child) } catch (error) {
      report.passed = false
      report.cleanupFailure = { name: error.name, message: error.message }
      process.exitCode = 1
    }
  }
  if (temporary) await rm(temporary, { recursive: true, force: true })
  report.cleaned = active.size === 0 && report.processes.every((entry) => entry.groupAbsent)
  await writeFile(output, `${JSON.stringify(report, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ passed: report.passed, cleaned: report.cleaned, cases: report.cases, failure: report.failure, output }, null, 2)}\n`)
}
