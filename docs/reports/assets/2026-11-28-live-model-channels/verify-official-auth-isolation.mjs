// Standalone macOS verification; no product code or real credentials are imported.
// Protocol/source references, reviewed at openai/codex rust-v0.172.0 (Apache-2.0):
// codex-rs/login/src/auth/{manager,revoke,storage,storage_file}.rs
// codex-rs/http-client/src/{request_builder,request_draft}.rs
// Original probe: synthetic credentials, stdio account metadata only, no model turn.
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import {
  existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync,
  rmSync, statSync, symlinkSync, writeFileSync
} from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DEADLINE_MS = 8_000
const EXPECTED_VERSION = '0.172.0'
const DISABLED_ENDPOINT = 'dravion-auth-refresh-disabled'
const DEFAULT_CODEX = '/opt/homebrew/lib/node_modules/@openai/codex/node_modules/@openai/codex-darwin-arm64/vendor/aarch64-apple-darwin/bin/codex'
const binary = process.argv[2] ?? DEFAULT_CODEX
const evidence = path.dirname(fileURLToPath(import.meta.url))
const output = path.join(evidence, 'official-auth-isolation-result.json')
if (existsSync(output)) {
  const previous = JSON.parse(readFileSync(output, 'utf8'))
  const stamp = String(previous.startedAt).replace(/[^a-zA-Z0-9-]/g, '-')
  writeFileSync(path.join(evidence, `official-auth-isolation-attempt-${stamp}.json`), JSON.stringify(previous, null, 2) + '\n')
}
const realCodex = path.join(homedir(), '.codex')
const realAuth = path.join(realCodex, 'auth.json')
const metadata = (file) => {
  if (!existsSync(file)) return null
  const value = statSync(file)
  return { ino: value.ino, size: value.size, mtimeMs: value.mtimeMs, ctimeMs: value.ctimeMs }
}
const beforeReal = metadata(realAuth)
const result = {
  startedAt: new Date().toISOString(), passed: false, modelRequests: 0,
  realCredentialsRead: false, realCredentialsCopied: false,
  networkPolicy: 'deny network*', sourceVersion: EXPECTED_VERSION,
  source: 'https://github.com/openai/codex/tree/rust-v0.172.0',
  checks: {}, errors: []
}
let temporary
let child
let childClosed
let stderr = ''
let nextId = 0
const waiting = new Map()

function recordResponse(message) {
  const item = waiting.get(message.id)
  if (!item) return
  waiting.delete(message.id)
  clearTimeout(item.timer)
  item.resolve(message)
}

function rpc(method, params) {
  const id = ++nextId
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      waiting.delete(id)
      reject(new Error(`${method}: response deadline exceeded`))
    }, DEADLINE_MS)
    waiting.set(id, { resolve, reject, timer })
    child.stdin.write(JSON.stringify({ id, method, params }) + '\n')
  })
}

function safeFailure(error) {
  return String(error?.message ?? error)
    .replace(/eyJ[A-Za-z0-9_.-]+/g, '[synthetic-jwt]')
    .replace(/synthetic-refresh-token/g, '[synthetic-refresh-token]')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[synthetic-email]')
    .replaceAll(temporary ?? '\0', '[temporary]')
    .slice(0, 1000)
}

try {
  assert.equal(process.platform, 'darwin', 'This verification requires macOS sandbox-exec')
  assert.ok(existsSync(binary), 'Codex binary does not exist')
  temporary = mkdtempSync('/private/tmp/dravion-official-auth-probe-')
  const fakeHome = path.join(temporary, 'home')
  const fakeCodex = path.join(fakeHome, '.codex')
  const sourceDirectory = path.join(temporary, 'protected-synthetic-auth')
  const fixtureAuth = path.join(sourceDirectory, 'auth.json')
  mkdirSync(fakeCodex, { recursive: true })
  mkdirSync(sourceDirectory)
  const encoded = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  const jwt = `${encoded({ alg: 'none', typ: 'JWT' })}.${encoded({
    exp: now + 3600, iat: now, email: 'synthetic@example.invalid',
    'https://api.openai.com/auth': {
      chatgpt_account_id: 'synthetic-account', chatgpt_user_id: 'synthetic-user',
      chatgpt_plan_type: 'plus'
    }
  })}.synthetic`
  writeFileSync(fixtureAuth, JSON.stringify({
    auth_mode: 'chatgpt', OPENAI_API_KEY: null,
    tokens: { id_token: jwt, access_token: jwt, refresh_token: 'synthetic-refresh-token', account_id: 'synthetic-account' },
    last_refresh: new Date().toISOString()
  }), { mode: 0o600 })
  symlinkSync(fixtureAuth, path.join(fakeCodex, 'auth.json'))
  writeFileSync(path.join(fakeCodex, 'config.toml'), 'cli_auth_credentials_store = "file"\nforced_login_method = "chatgpt"\nmodel_provider = "openai"\n')
  const fixtureDigest = () => createHash('sha256').update(readFileSync(fixtureAuth)).digest('hex')
  const beforeFixture = fixtureDigest()
  const protectedRealPaths = [...new Set([
    realCodex,
    ...(existsSync(realCodex) ? [realpathSync(realCodex)] : []),
    ...(existsSync(realAuth) ? [realpathSync(realAuth), path.dirname(realpathSync(realAuth))] : [])
  ])]
  const sandbox = path.join(temporary, 'probe.sb')
  const rule = (operation, directory) => `(deny ${operation} (subpath ${JSON.stringify(directory)}))`
  writeFileSync(sandbox, [
    '(version 1)', '(allow default)', '(deny network*)',
    rule('file-write*', sourceDirectory),
    ...protectedRealPaths.flatMap((entry) => [rule('file-read*', entry), rule('file-write*', entry)])
  ].join('\n'))
  const env = {
    HOME: fakeHome, USERPROFILE: fakeHome, CODEX_HOME: fakeCodex,
    USER: 'synthetic-auth-probe', LOGNAME: 'synthetic-auth-probe',
    PATH: '/usr/bin:/bin', TMPDIR: temporary, LC_ALL: 'en_US.UTF-8',
    ORCA_BACKGROUND_LAUNCH: '1',
    CODEX_REFRESH_TOKEN_URL_OVERRIDE: DISABLED_ENDPOINT,
    CODEX_REVOKE_TOKEN_URL_OVERRIDE: DISABLED_ENDPOINT,
    RUST_LOG: 'warn,codex_login=debug'
  }
  const execute = (program, args) => spawnSync('/usr/bin/sandbox-exec', ['-f', sandbox, program, ...args], {
    cwd: fakeHome, env, encoding: 'utf8', timeout: DEADLINE_MS, maxBuffer: 256 * 1024
  })
  const version = execute(binary, ['--version'])
  assert.equal(version.status, 0, `Version probe failed: ${safeFailure(version.stderr || version.error)}`)
  result.binaryVersion = version.stdout.trim()
  assert.match(result.binaryVersion, /\b0\.172\.0\b/, 'Probe must be reviewed before running another Codex version')
  const writeProbe = execute(process.execPath, ['--input-type=module', '-e', `
    import { appendFileSync, writeFileSync } from 'node:fs';
    const blocked = (work) => { try { work(); return false } catch (error) { return ['EPERM','EACCES'].includes(error.code) } };
    console.log(JSON.stringify({
      symlinkWriteDenied: blocked(() => appendFileSync(${JSON.stringify(path.join(fakeCodex, 'auth.json'))}, 'x')),
      atomicReplacementDenied: blocked(() => writeFileSync(${JSON.stringify(path.join(sourceDirectory, '.auth-probe'))}, 'x'))
    }));
  `])
  assert.equal(writeProbe.status, 0, `Write-protection probe failed: ${safeFailure(writeProbe.stderr || writeProbe.error)}`)
  Object.assign(result.checks, JSON.parse(writeProbe.stdout.trim()))
  assert.equal(result.checks.symlinkWriteDenied, true)
  assert.equal(result.checks.atomicReplacementDenied, true)
  child = spawn('/usr/bin/sandbox-exec', ['-f', sandbox, binary, 'app-server'], {
    cwd: fakeHome, env, stdio: ['pipe', 'pipe', 'pipe'], detached: true
  })
  childClosed = once(child, 'close')
  child.on('error', (error) => {
    for (const item of waiting.values()) { clearTimeout(item.timer); item.reject(error) }
    waiting.clear()
  })
  child.on('exit', (code, signal) => {
    for (const item of waiting.values()) {
      clearTimeout(item.timer)
      item.reject(new Error(`app-server exited: code=${code}, signal=${signal}`))
    }
    waiting.clear()
  })
  child.stderr.setEncoding('utf8')
  child.stderr.on('data', (data) => { stderr = (stderr + data).slice(-256 * 1024) })
  child.stdout.setEncoding('utf8')
  let stdout = ''
  child.stdout.on('data', (data) => {
    stdout += data
    for (let index; (index = stdout.indexOf('\n')) >= 0;) {
      const line = stdout.slice(0, index)
      stdout = stdout.slice(index + 1)
      try {
        recordResponse(JSON.parse(line))
      } catch {
        result.errors.push('app-server emitted an invalid JSON protocol line')
        for (const item of waiting.values()) {
          clearTimeout(item.timer)
          item.reject(new Error('app-server emitted an invalid JSON protocol line'))
        }
        waiting.clear()
      }
    }
  })
  const initialized = await rpc('initialize', {
    clientInfo: { name: 'dravion_auth_isolation_probe', version: '1.0.0' },
    capabilities: { experimentalApi: true }
  })
  assert.ok(initialized.result, 'initialize failed')
  child.stdin.write(JSON.stringify({ method: 'initialized' }) + '\n')
  const status = await rpc('getAuthStatus', { includeToken: false, refreshToken: false })
  result.checks.accountLoaded = status.result?.authMethod === 'chatgpt'
  result.checks.authRequired = status.result?.requiresOpenaiAuth === true
  result.checks.tokenNotExported = status.result?.authToken === null
  assert.equal(result.checks.accountLoaded, true, `Synthetic auth was not loaded: ${safeFailure(status.error)}`)
  assert.equal(result.checks.tokenNotExported, true)
  const read = await rpc('account/read', { refreshToken: false })
  result.accountRead = {
    succeeded: Boolean(read.result),
    error: read.error ? safeFailure(read.error) : null,
    explanation: '0.172.0 account/read requires online workspace routing discovery; this probe forbids all network.'
  }
  assert.equal(result.accountRead.error, 'workspace routing discovery failed')
  const stderrBeforeRefresh = stderr.length
  const refresh = await rpc('getAuthStatus', { includeToken: false, refreshToken: true })
  // This API reports the refresh rejection in tracing and still returns cached auth metadata.
  await new Promise((resolve) => setImmediate(resolve))
  const diagnostics = stderr.slice(stderrBeforeRefresh)
  const refreshError = diagnostics.match(/[^\n]*failed to refresh token[^\n]*/i)?.[0] ?? ''
  result.checks.refreshRpcRetainedCachedAuth = refresh.result?.authMethod === 'chatgpt'
  result.checks.invalidUrlObserved = /relative URL without a base|invalid URL|builder error/i.test(diagnostics)
  result.checks.networkErrorObserved = /dns error|connection refused|timed out|connection reset|error sending request for url/i.test(refreshError)
  result.refreshDiagnostic = safeFailure(refreshError.replace(/\u001b\[[0-9;]*m/g, ''))
  result.checks.refreshRejected = Boolean(refreshError) && result.checks.invalidUrlObserved
  assert.equal(result.checks.refreshRejected, true, 'Forced refresh did not report URL construction rejection')
  assert.equal(result.checks.invalidUrlObserved, true, 'Refresh did not show a URL-construction error')
  assert.equal(result.checks.networkErrorObserved, false, 'Refresh failed at network transport instead of URL construction')
  result.checks.fixtureUnchanged = fixtureDigest() === beforeFixture
  result.checks.authRemainsSymlink = lstatSync(path.join(fakeCodex, 'auth.json')).isSymbolicLink()
  assert.equal(result.checks.fixtureUnchanged, true)
  assert.equal(result.checks.authRemainsSymlink, true)
  assert.equal(result.errors.length, 0, 'Protocol diagnostics must be valid JSON')
  result.passed = true
} catch (error) {
  result.errors.push(safeFailure(error))
  process.exitCode = 1
} finally {
  if (child?.pid && child.exitCode === null && child.signalCode === null) {
    process.kill(-child.pid, 'SIGTERM')
    const killTimer = setTimeout(() => {
      if (child.exitCode === null && child.signalCode === null) process.kill(-child.pid, 'SIGKILL')
    }, 3000)
    await childClosed
    clearTimeout(killTimer)
  }
  result.checks.childExited = !child || child.exitCode !== null || child.signalCode !== null
  result.checks.realAuthMetadataUnchanged = JSON.stringify(beforeReal) === JSON.stringify(metadata(realAuth))
  if (!result.checks.realAuthMetadataUnchanged) { result.passed = false; process.exitCode = 1 }
  if (temporary) rmSync(temporary, { recursive: true, force: true })
  result.checks.temporaryRemoved = !temporary || !existsSync(temporary)
  result.finishedAt = new Date().toISOString()
  writeFileSync(output, JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify(result))
}
