// One fixed Hiyo route; no real model request without --run. Run from the repository root:
// node --import tsx docs/reports/assets/2026-11-28-live-model-channels/verify-hiyo-native.ts
// The stdio transport/cleanup follows verify-official-auth-isolation.mjs in this directory.
import assert from 'node:assert/strict'
import { spawn, spawnSync, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import type { CodexAppServerConnection } from '../../../../src/main/codex/app-server/codex-app-server-connection-types'
import { initializeCodexAppServerConnection } from '../../../../src/main/codex/app-server/codex-app-server-handshake'
import { CODEX_APP_SERVER_NOTIFICATION_METHODS } from '../../../../src/main/codex/app-server/codex-app-server-notification-schema'
import {
  readRecord,
  readString,
  readTextContent
} from '../../../../src/main/codex/app-server/codex-item-field-readers'
import {
  codexReadOnlyMcpOff,
  codexReadOnlyThreadConfig
} from '../../../../src/main/codex/structured/prompts/codex-structured-read-only'

const TARGET = {
  app: 'codex' as const,
  providerId: 'ccs-c63d424768622f113ad2087371b547facf68efa9ebe104a87f182850bc30f489',
  name: 'Hiyo Free',
  model: 'gpt-5.5',
  caseId: '5541b77f2f64306f'
}
const BINARY =
  '/opt/homebrew/lib/node_modules/@openai/codex/node_modules/@openai/codex-darwin-arm64/vendor/aarch64-apple-darwin/bin/codex'
const VERSION = '0.172.0'
const PROVIDER = 'orca_cc_switch'
const AUTH_ENV = 'ORCA_CC_SWITCH_API_KEY'
const RUN_DEADLINE_MS = 55_000
const RPC_TIMEOUT_MS = 8_000
const INTERRUPT_TIMEOUT_MS = 750
const MAX_LINE_CHARS = 1024 * 1024
const MAX_STDOUT_CHARS = 8 * MAX_LINE_CHARS
const MAX_ITEM_SHAPES = 128
const MAX_STREAM_CHARS = 8192
const METHODS = new Set<string>(CODEX_APP_SERVER_NOTIFICATION_METHODS)
const ITEM_TYPES = new Set([
  'agentMessage',
  'userMessage',
  'reasoning',
  'plan',
  'commandExecution',
  'fileChange',
  'mcpToolCall',
  'dynamicToolCall',
  'webSearch',
  'imageView',
  'imageGeneration',
  'collabAgentToolCall',
  'collabAgentSpawn',
  'collabAgentInteraction',
  'collabAgentWaiting',
  'collabAgentClose',
  'contextCompaction',
  'message',
  'function_call',
  'function_call_output',
  'web_search_call',
  'computer_call',
  'image_generation_call',
  'local_shell_call',
  'custom_tool_call'
])
const NON_TOOL_TYPES = new Set([
  'agentMessage',
  'userMessage',
  'reasoning',
  'plan',
  'message',
  'contextCompaction'
])
const TURN_STATUSES = new Set(['inProgress', 'completed', 'interrupted', 'failed'])
type Source =
  | 'item/started'
  | 'item/completed'
  | 'turn/completed'
  | 'turn/start'
  | 'rawResponseItem/completed'
  | 'rawResponse/completed'
type SafeCode =
  | 'invalid_arguments'
  | 'output_exists'
  | 'unsupported_platform'
  | 'binary_missing'
  | 'binary_version'
  | 'route_rejected'
  | 'resolver_failed'
  | 'spawn_failed'
  | 'rpc_failed'
  | 'rpc_timeout'
  | 'protocol_invalid'
  | 'protocol_limit'
  | 'app_server_closed'
  | 'reply_invalid'
  | 'tool_attempt'
  | 'deadline'
  | 'signal'
  | 'cleanup_failed'
  | 'internal_failure'

class ProbeFailure extends Error {
  constructor(readonly code: SafeCode) {
    super(code)
  }
}

function failureCode(error: unknown): SafeCode {
  return error instanceof ProbeFailure ? error.code : 'internal_failure'
}

function kind(value: unknown): string {
  if (value === undefined) return 'missing'
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  return ['string', 'number', 'boolean', 'object'].includes(typeof value) ? typeof value : 'unknown'
}

class Projection {
  readonly methodCounts: Record<string, number> = Object.create(null)
  readonly items: Array<Record<string, unknown>> = []
  readonly streams = new Map<string, string>()
  terminal: Record<string, unknown> | null = null
  turnStart: Record<string, unknown> | null = null
  liveText = false
  terminalText = false
  rawText = false
  liveExact = false
  terminalExact = false
  rawExact = false
  itemShapesDropped = 0
  deltaChars = 0
  deltaMarkerMatched = false
  streamTruncated = false
  toolObserved = false
  constructor(
    readonly marker: string,
    readonly expected: string
  ) {}

  text(value: string) {
    return {
      textLength: value.length,
      challengeMarkerMatched: value.includes(this.marker),
      exactAnswerMatched: value.trim() === this.expected
    }
  }

  item(source: Source, value: unknown): Record<string, unknown> {
    const item = readRecord(value)
    const type = typeof item.type === 'string' && ITEM_TYPES.has(item.type) ? item.type : 'unknown'
    const text = readString(item, 'text') ?? readTextContent(item, 'content') ?? ''
    const summary = readTextContent(item, 'summary') ?? ''
    const stats = this.text(text)
    const assistant = type === 'agentMessage' || (type === 'message' && item.role === 'assistant')
    if (assistant) {
      if (source === 'turn/completed') {
        this.terminalText ||= text.length > 0
        this.terminalExact ||= stats.exactAnswerMatched
      } else if (source.startsWith('raw')) {
        this.rawText ||= text.length > 0
        this.rawExact ||= stats.exactAnswerMatched
      } else if (source !== 'turn/start') {
        this.liveText ||= text.length > 0
        if (source === 'item/completed') this.liveExact = stats.exactAnswerMatched
      }
    }
    if (!source.startsWith('raw') && !NON_TOOL_TYPES.has(type)) this.toolObserved = true
    const shape = {
      source,
      type,
      idPresent: typeof item.id === 'string',
      textFieldKind: kind(item.text),
      contentKind: kind(item.content),
      contentParts: Array.isArray(item.content) ? item.content.length : null,
      ...stats,
      summaryTextLength: summary.length,
      summaryMarkerMatched: summary.includes(this.marker)
    }
    if (this.items.length < MAX_ITEM_SHAPES) this.items.push(shape)
    else this.itemShapesDropped++
    return shape
  }

  turn(source: 'turn/completed' | 'turn/start', value: unknown): Record<string, unknown> {
    const turn = readRecord(value)
    const items = Array.isArray(turn.items) ? turn.items : []
    const shape = {
      status:
        typeof turn.status === 'string' && TURN_STATUSES.has(turn.status) ? turn.status : 'unknown',
      errorPresent: turn.error !== undefined && turn.error !== null,
      itemsKind: kind(turn.items),
      itemCount: Array.isArray(turn.items) ? items.length : null,
      items: items.slice(0, MAX_ITEM_SHAPES).map((item) => this.item(source, item)),
      itemsTruncated: items.length > MAX_ITEM_SHAPES
    }
    if (source === 'turn/completed') this.terminal = shape
    else this.turnStart = shape
    return shape
  }

  notification(method: string, raw: unknown, includeContent: boolean): void {
    const safeMethod = METHODS.has(method) ? method : 'unknown'
    this.methodCounts[safeMethod] = (this.methodCounts[safeMethod] ?? 0) + 1
    if (!includeContent) return
    const params = readRecord(raw)
    if (
      method === 'item/started' ||
      method === 'item/completed' ||
      method === 'rawResponseItem/completed'
    ) {
      this.item(method, params.item)
    } else if (method === 'turn/completed') {
      this.turn(method, params.turn)
    } else if (method === 'rawResponse/completed') {
      const response = readRecord(params.response)
      const output = response.output ?? params.output ?? params.items
      if (Array.isArray(output)) {
        for (const item of output.slice(0, MAX_ITEM_SHAPES)) this.item(method, item)
      }
    } else if (method === 'item/agentMessage/delta' && typeof params.delta === 'string') {
      const itemId = typeof params.itemId === 'string' ? params.itemId : 'missing'
      if (!this.streams.has(itemId) && this.streams.size >= MAX_ITEM_SHAPES) {
        this.streamTruncated = true
        return
      }
      const combined = (this.streams.get(itemId) ?? '') + params.delta
      this.streamTruncated ||= combined.length > MAX_STREAM_CHARS
      const text = combined.slice(0, MAX_STREAM_CHARS)
      this.streams.set(itemId, text)
      this.deltaChars += params.delta.length
      this.liveText ||= params.delta.length > 0
      this.deltaMarkerMatched ||= text.includes(this.marker)
    }
  }

  result() {
    const completed = this.terminal?.status === 'completed'
    const liveExact =
      this.liveExact || [...this.streams.values()].some((text) => text.trim() === this.expected)
    return {
      notificationMethodCounts: this.methodCounts,
      itemShapes: this.items,
      itemShapesDropped: this.itemShapesDropped,
      agentMessageDeltas: {
        textLength: this.deltaChars,
        itemCount: this.streams.size,
        challengeMarkerMatched: this.deltaMarkerMatched,
        truncated: this.streamTruncated
      },
      turnStartShape: this.turnStart,
      terminalTurnShape: this.terminal,
      observations: {
        liveAssistantText: this.liveText,
        terminalAssistantText: this.terminalText,
        rawAssistantText: this.rawText,
        liveExactAnswer: liveExact,
        terminalExactAnswer: this.terminalExact,
        rawExactAnswer: this.rawExact,
        toolObserved: this.toolObserved
      },
      classification: !completed
        ? 'turn_not_completed'
        : this.liveText
          ? 'live_text_observed'
          : this.terminalText
            ? 'terminal_items_only_text'
            : this.rawText
              ? 'raw_response_only_text'
              : 'completed_without_assistant_text',
      // No text from the provider is ever copied into evidence. Only our known challenge is emitted.
      correctSyntheticAnswer: completed && (liveExact || this.terminalExact) ? this.expected : null
    }
  }
}

type Waiting = {
  resolve: (value: unknown) => void
  reject: (error: Error) => void
  timer: NodeJS.Timeout
}

function connectionFor(
  child: ChildProcessWithoutNullStreams,
  notify: (method: string, params: unknown) => void,
  fail: (code: SafeCode) => void,
  lifecycle: { turnRequests: number; serverRequestsDeclined: number }
): CodexAppServerConnection & { rejectAll: (code: SafeCode) => void } {
  let sequence = 0
  let closed = false
  let buffer = ''
  let totalChars = 0
  const pending = new Map<number, Waiting>()
  const rejectAll = (code: SafeCode) => {
    for (const call of pending.values()) {
      clearTimeout(call.timer)
      call.reject(new ProbeFailure(code))
    }
    pending.clear()
  }
  const write = (frame: unknown) => {
    if (closed || child.stdin.destroyed) throw new ProbeFailure('app_server_closed')
    child.stdin.write(JSON.stringify(frame) + '\n')
  }
  child.stderr.resume() // Drain without retaining or forwarding any native diagnostics.
  child.stdin.on('error', () => fail('app_server_closed'))
  child.on('error', () => {
    closed = true
    rejectAll('spawn_failed')
    fail('spawn_failed')
  })
  child.on('close', () => {
    closed = true
    rejectAll('app_server_closed')
    fail('app_server_closed')
  })
  child.stdout.setEncoding('utf8')
  child.stdout.on('data', (chunk: string) => {
    totalChars += chunk.length
    buffer += chunk
    if (totalChars > MAX_STDOUT_CHARS || buffer.length > MAX_LINE_CHARS) {
      buffer = ''
      fail('protocol_limit')
      return
    }
    for (let index; (index = buffer.indexOf('\n')) >= 0;) {
      const line = buffer.slice(0, index)
      buffer = buffer.slice(index + 1)
      try {
        const message = readRecord(JSON.parse(line))
        if (typeof message.method === 'string') {
          if (typeof message.id === 'number' || typeof message.id === 'string') {
            lifecycle.serverRequestsDeclined++
            write({
              id: message.id,
              error: { code: -32601, message: 'This diagnostic authorizes replies only.' }
            })
            fail('tool_attempt')
          } else notify(message.method, message.params)
        } else if (typeof message.id === 'number') {
          const call = pending.get(message.id)
          if (!call) continue
          pending.delete(message.id)
          clearTimeout(call.timer)
          if ('error' in message) call.reject(new ProbeFailure('rpc_failed'))
          else if ('result' in message) call.resolve(message.result)
          else call.reject(new ProbeFailure('protocol_invalid'))
        } else fail('protocol_invalid')
      } catch {
        fail('protocol_invalid')
        return
      }
    }
  })
  return {
    get pid() {
      return child.pid
    },
    get closed() {
      return closed
    },
    rejectAll,
    request(method, params, options) {
      if (method === 'turn/start' && ++lifecycle.turnRequests > 1)
        return Promise.reject(new ProbeFailure('protocol_invalid'))
      const id = ++sequence
      return new Promise((resolveReply, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id)
          reject(new ProbeFailure('rpc_timeout'))
        }, options?.timeoutMs ?? RPC_TIMEOUT_MS)
        pending.set(id, {
          resolve: (result) => {
            options?.onReply?.(result)
            resolveReply(result)
          },
          reject,
          timer
        })
        try {
          write({ id, method, params })
        } catch {
          clearTimeout(timer)
          pending.delete(id)
          reject(new ProbeFailure('app_server_closed'))
        }
      })
    },
    notify: (method, params) => write({ method, params }),
    respond: (id, result) => write({ id, result }),
    respondWithError: (id, code, message) => write({ id, error: { code, message } }),
    close: async () => closed
  }
}

function groupExists(pid: number): boolean {
  try {
    process.kill(-pid, 0)
    return true
  } catch (error) {
    if (readRecord(error).code === 'ESRCH') return false
    throw new ProbeFailure('cleanup_failed')
  }
}

async function stopChild(child: ChildProcessWithoutNullStreams | undefined): Promise<boolean> {
  if (!child?.pid) return true
  const signal = (value: NodeJS.Signals) => {
    try {
      process.kill(-child.pid!, value)
    } catch (error) {
      if (readRecord(error).code !== 'ESRCH') throw new ProbeFailure('cleanup_failed')
    }
  }
  signal('SIGTERM')
  for (let attempt = 0; attempt < 20 && groupExists(child.pid); attempt++) await delay(50)
  if (groupExists(child.pid)) signal('SIGKILL')
  for (let attempt = 0; attempt < 20 && groupExists(child.pid); attempt++) await delay(50)
  return !groupExists(child.pid)
}

async function runNative(projection: Projection) {
  const started = Date.now()
  const lifecycle = {
    resolverRead: false,
    versionVerified: false,
    threadStarted: false,
    turnRequests: 0,
    serverRequestsDeclined: 0,
    deadlineMs: RUN_DEADLINE_MS,
    interruptRequested: false,
    interruptAcknowledged: false,
    childExited: false,
    temporaryRemoved: false,
    realAuthRead: false
  }
  const errors: SafeCode[] = []
  let temporary: string | undefined
  let child: ChildProcessWithoutNullStreams | undefined
  let connection: ReturnType<typeof connectionFor> | undefined
  let threadId: string | undefined
  let turnId: string | undefined
  let earlyTerminalId: string | undefined
  let stopped = false
  let closing = false
  const done = Promise.withResolvers<void>()
  void done.promise.catch(() => {})
  const fail = (code: SafeCode) => {
    if (closing || stopped) return
    stopped = true
    errors.push(code)
    connection?.rejectAll(code)
    done.reject(new ProbeFailure(code))
  }
  const check = () => {
    if (stopped) throw new ProbeFailure(errors[0] ?? 'internal_failure')
  }
  const abort = () => fail('signal')
  const deadline = setTimeout(() => fail('deadline'), RUN_DEADLINE_MS)
  process.once('SIGINT', abort)
  process.once('SIGTERM', abort)
  try {
    if (process.platform !== 'darwin') throw new ProbeFailure('unsupported_platform')
    if (!existsSync(BINARY)) throw new ProbeFailure('binary_missing')
    temporary = mkdtempSync('/private/tmp/dravion-hiyo-native-')
    const fakeHome = join(temporary, 'home')
    const fakeCodex = join(fakeHome, '.codex')
    mkdirSync(fakeCodex, { recursive: true, mode: 0o700 })
    // Only public options are written; provider settings and credentials remain in process memory.
    writeFileSync(
      join(fakeCodex, 'config.toml'),
      ['cli_auth_credentials_store = "file"', '[history]', 'persistence = "none"', ''].join('\n'),
      { mode: 0o600 }
    )
    const sandbox = join(temporary, 'probe.sb')
    writeFileSync(
      sandbox,
      [
        '(version 1)',
        '(allow default)',
        `(deny file-read* (subpath ${JSON.stringify(homedir())}))`,
        '(deny file-write*)',
        `(allow file-write* (subpath ${JSON.stringify(temporary)}) (literal "/dev/null"))`,
        '(deny process-exec)',
        `(allow process-exec (literal ${JSON.stringify(BINARY)}))`,
        ''
      ].join('\n'),
      { mode: 0o600 }
    )
    const env = {
      HOME: fakeHome,
      USERPROFILE: fakeHome,
      CODEX_HOME: fakeCodex,
      USER: 'dravion-hiyo-probe',
      LOGNAME: 'dravion-hiyo-probe',
      PATH: '/usr/bin:/bin',
      TMPDIR: temporary,
      LC_ALL: 'en_US.UTF-8',
      RUST_LOG: 'off',
      ORCA_BACKGROUND_LAUNCH: '1',
      CODEX_REFRESH_TOKEN_URL_OVERRIDE: 'dravion-auth-refresh-disabled',
      CODEX_REVOKE_TOKEN_URL_OVERRIDE: 'dravion-auth-refresh-disabled'
    }
    const version = spawnSync('/usr/bin/sandbox-exec', ['-f', sandbox, BINARY, '--version'], {
      cwd: fakeHome,
      env,
      encoding: 'utf8',
      timeout: 6000,
      maxBuffer: 64 * 1024
    })
    if (version.status !== 0 || version.stdout.trim() !== `codex-cli ${VERSION}`)
      throw new ProbeFailure('binary_version')
    lifecycle.versionVerified = true
    check()
    // Importing and reading real CCS credentials is strictly behind the --run branch.
    let provider: import('../../../../src/main/cc-switch/cc-switch-provider').ResolvedCcSwitchProvider
    try {
      const { resolveCcSwitchProvider } =
        await import('../../../../src/main/cc-switch/cc-switch-provider')
      lifecycle.resolverRead = true
      provider = resolveCcSwitchProvider({
        app: TARGET.app,
        providerId: TARGET.providerId,
        model: TARGET.model
      })
    } catch {
      throw new ProbeFailure('resolver_failed')
    }
    if (
      provider.name !== TARGET.name ||
      provider.app !== 'codex' ||
      provider.model !== TARGET.model ||
      provider.protocol !== 'responses'
    )
      throw new ProbeFailure('route_rejected')
    check()
    // Same provider override and API-key env name as cc-switch-codex-launch.ts; never printed.
    const args = [
      '-f',
      sandbox,
      BINARY,
      '-c',
      `model_provider=${JSON.stringify(PROVIDER)}`,
      '-c',
      `model_providers.${PROVIDER}={ name="CC Switch", base_url=${JSON.stringify(provider.baseURL)}, wire_api="responses", env_key="${AUTH_ENV}", requires_openai_auth=false }`,
      '-c',
      `model=${JSON.stringify(TARGET.model)}`,
      'app-server'
    ]
    child = spawn('/usr/bin/sandbox-exec', args, {
      cwd: fakeHome,
      env: { ...env, [AUTH_ENV]: provider.key },
      detached: true,
      stdio: ['pipe', 'pipe', 'pipe']
    })
    connection = connectionFor(
      child,
      (method, raw) => {
        const params = readRecord(raw)
        const turn = readRecord(params.turn)
        const notificationTurn = readString(params, 'turnId') ?? readString(turn, 'id')
        const inScope =
          threadId !== undefined &&
          params.threadId === threadId &&
          (!turnId || notificationTurn === null || notificationTurn === turnId)
        projection.notification(method, raw, inScope)
        if (inScope && projection.toolObserved) fail('tool_attempt')
        if (inScope && method === 'turn/completed') {
          if (notificationTurn === null) {
            fail('reply_invalid')
            return
          }
          earlyTerminalId = notificationTurn
          if (turnId === notificationTurn) done.resolve()
        }
      },
      fail,
      lifecycle
    )
    await initializeCodexAppServerConnection(connection, RPC_TIMEOUT_MS)
    check()
    const mcpOff = await codexReadOnlyMcpOff(connection, fakeHome)
    check()
    const opened = readRecord(
      await connection.request('thread/start', {
        cwd: fakeHome,
        ephemeral: true,
        model: TARGET.model,
        modelProvider: PROVIDER,
        approvalPolicy: 'never',
        sandbox: 'read-only',
        threadSource: 'user',
        config: { ...codexReadOnlyThreadConfig('reply-only'), ...mcpOff },
        developerInstructions:
          'Answer the synthetic challenge directly. Do not use tools, read files, or access the network.'
      })
    )
    threadId = readString(readRecord(opened.thread), 'id') ?? undefined
    if (!threadId) throw new ProbeFailure('reply_invalid')
    lifecycle.threadStarted = true
    check()
    const startedTurn = readRecord(
      await connection.request('turn/start', {
        threadId,
        input: [
          {
            type: 'text',
            text: `Reply with exactly this synthetic validation line and nothing else: ${projection.expected}`,
            text_elements: []
          }
        ]
      })
    )
    const turn = readRecord(startedTurn.turn)
    turnId = readString(turn, 'id') ?? undefined
    if (!turnId) throw new ProbeFailure('reply_invalid')
    projection.turn('turn/start', turn)
    if (earlyTerminalId === turnId) done.resolve()
    check()
    await done.promise
  } catch (error) {
    const code = failureCode(error)
    if (!errors.includes(code)) errors.push(code)
  } finally {
    clearTimeout(deadline)
    closing = true
    if (connection && threadId && (turnId ?? earlyTerminalId) && projection.terminal === null) {
      lifecycle.interruptRequested = true
      try {
        await connection.request(
          'turn/interrupt',
          { threadId, turnId: turnId ?? earlyTerminalId },
          { timeoutMs: INTERRUPT_TIMEOUT_MS }
        )
        lifecycle.interruptAcknowledged = true
      } catch {
        /* The process group is stopped below even when the provider cannot acknowledge. */
      }
    }
    try {
      lifecycle.childExited = await stopChild(child)
    } catch {
      errors.push('cleanup_failed')
    }
    connection?.rejectAll('app_server_closed')
    try {
      if (temporary) rmSync(temporary, { recursive: true, force: true })
      lifecycle.temporaryRemoved = temporary === undefined || !existsSync(temporary)
    } catch {
      errors.push('cleanup_failed')
    }
    process.removeListener('SIGINT', abort)
    process.removeListener('SIGTERM', abort)
  }
  if (!lifecycle.childExited || !lifecycle.temporaryRemoved) errors.push('cleanup_failed')
  return {
    lifecycle,
    elapsedMs: Date.now() - started,
    errors: [...new Set(errors)],
    ...projection.result()
  }
}

function selfTest() {
  const marker = 'DRAVION_HIYO_SYNTHETIC_TEST'
  const expected = `${marker} 17`
  const fixture = () => new Projection(marker, expected)
  const terminal = fixture()
  terminal.notification(
    'turn/completed',
    { turn: { status: 'completed', items: [{ id: 't', type: 'agentMessage', text: expected }] } },
    true
  )
  assert.equal(terminal.result().classification, 'terminal_items_only_text')
  assert.equal(terminal.result().correctSyntheticAnswer, expected)
  const live = fixture()
  live.notification('item/agentMessage/delta', { itemId: 'a', delta: expected.slice(0, 8) }, true)
  live.notification('item/agentMessage/delta', { itemId: 'a', delta: expected.slice(8) }, true)
  live.notification('turn/completed', { turn: { status: 'completed', items: [] } }, true)
  assert.equal(live.result().classification, 'live_text_observed')
  assert.equal(live.result().correctSyntheticAnswer, expected)
  const empty = fixture()
  empty.notification('turn/completed', { turn: { status: 'completed', items: [] } }, true)
  assert.equal(empty.result().classification, 'completed_without_assistant_text')
  assert.equal(empty.result().correctSyntheticAnswer, null)
  const content = fixture()
  content.notification(
    'item/completed',
    {
      item: { type: 'agentMessage', text: '', content: [{ type: 'output_text', text: expected }] }
    },
    true
  )
  assert.equal(content.liveExact, true)
  const secret = 'SYNTHETIC_SECRET_MUST_NEVER_ESCAPE'
  const address = 'https://synthetic-private.invalid/DO_NOT_RECORD'
  const poisoned = fixture()
  poisoned.notification(address, { key: secret }, true)
  poisoned.notification(
    'item/completed',
    {
      item: { type: address, id: secret, text: `${secret} ${address}`, content: [{ text: secret }] }
    },
    true
  )
  poisoned.notification(
    'turn/completed',
    {
      turn: {
        status: secret,
        error: { message: address },
        items: [{ type: 'reasoning', summary: [{ text: secret }] }]
      }
    },
    true
  )
  const saved = JSON.stringify(poisoned.result())
  assert.ok(!saved.includes(secret) && !saved.includes(address))
  assert.equal(poisoned.result().correctSyntheticAnswer, null)
  const foreign = fixture()
  foreign.notification('item/completed', { item: { type: 'agentMessage', text: expected } }, false)
  assert.equal(foreign.liveText, false)
  const raw = fixture()
  raw.notification(
    'rawResponseItem/completed',
    {
      item: {
        type: 'message',
        role: 'assistant',
        content: [{ type: 'output_text', text: expected }]
      }
    },
    true
  )
  raw.notification('turn/completed', { turn: { status: 'completed' } }, true)
  assert.equal(raw.result().classification, 'raw_response_only_text')
  assert.equal(raw.result().correctSyntheticAnswer, null)
  const bounded = fixture()
  for (let i = 0; i < MAX_ITEM_SHAPES + 1; i++)
    bounded.item('item/completed', { type: 'agentMessage', text: '' })
  assert.equal(bounded.items.length, MAX_ITEM_SHAPES)
  assert.equal(bounded.itemShapesDropped, 1)
  bounded.notification('item/agentMessage/delta', { delta: 'x'.repeat(MAX_STREAM_CHARS + 1) }, true)
  assert.equal(bounded.streamTruncated, true)
  assert.equal(bounded.streams.get('missing')?.length, MAX_STREAM_CHARS)
  return {
    passed: true,
    cases: [
      'terminal-only-answer',
      'split-stream-answer',
      'empty-completed-turn',
      'content-text-fallback',
      'secret-and-url-projection',
      'unmatched-scope-excluded',
      'raw-only-answer',
      'bounded-items-and-stream'
    ],
    resolverRead: false,
    nativeSpawned: false,
    modelRequests: 0
  }
}

async function main() {
  const args = process.argv.slice(2)
  const allowed = args.every(
    (arg) =>
      arg === '--run' ||
      arg === '--self-test' ||
      /^--out=[a-zA-Z0-9][a-zA-Z0-9_-]*\.json$/.test(arg)
  )
  if (
    !allowed ||
    new Set(args).size !== args.length ||
    (args.includes('--run') && args.includes('--self-test')) ||
    args.filter((arg) => arg.startsWith('--out=')).length > 1
  )
    throw new ProbeFailure('invalid_arguments')
  const mode = args.includes('--run') ? 'run' : args.includes('--self-test') ? 'self-test' : 'dry'
  const startedAt = new Date().toISOString()
  const basename =
    args.find((arg) => arg.startsWith('--out='))?.slice(6) ??
    `hiyo-native-${mode}-${startedAt.replace(/[^0-9A-Za-z-]/g, '-')}.json`
  const evidenceDirectory = dirname(resolve(process.argv[1]!))
  const output = join(evidenceDirectory, basename)
  if (existsSync(output)) throw new ProbeFailure('output_exists')
  const marker = `DRAVION_HIYO_${randomBytes(12).toString('hex')}`
  const projection = new Projection(marker, `${marker} 17`)
  const result =
    mode === 'run'
      ? await runNative(projection)
      : mode === 'self-test'
        ? selfTest()
        : {
            passed: true,
            resolverRead: false,
            nativeSpawned: false,
            modelRequests: 0,
            checks: {
              fixedRoute: TARGET,
              fixedBinary: BINARY,
              expectedVersion: VERSION,
              deadlineMs: RUN_DEADLINE_MS
            },
            isolation: {
              temporaryHome: true,
              realHomeReadDenied: true,
              environmentAllowlist: true,
              ephemeralThread: true,
              replyOnlyConfig: true
            },
            evidence:
              'Only allowlisted counts, item shapes, lengths, marker matches, safe failure codes, and a verified synthetic answer.'
          }
  const receipt = {
    schemaVersion: 1,
    mode,
    startedAt,
    finishedAt: new Date().toISOString(),
    target: TARGET,
    ...result
  }
  writeFileSync(output, JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
  console.log(
    JSON.stringify({
      mode,
      evidence: basename,
      errors: 'errors' in result ? result.errors : [],
      modelRequests: 'lifecycle' in result ? result.lifecycle.turnRequests : 0
    })
  )
  if ('errors' in result && result.errors.length > 0) process.exitCode = 1
}

void main().catch((error: unknown) => {
  console.error(JSON.stringify({ error: failureCode(error) }))
  process.exitCode = 1
})
