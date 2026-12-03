import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { parseArgs, stripVTControlCharacters } from 'node:util'
import pty from 'node-pty'
import xterm from '@xterm/headless'

const { values } = parseArgs({
  options: {
    claude: { type: 'string', default: '/opt/homebrew/bin/claude' },
    mode: { type: 'string', default: 'bare' }
  }
})
assert.ok(values.mode === 'bare' || values.mode === 'full', 'Mode must be bare or full')
const evidence = import.meta.dirname
const evidencePrefix = `claude-tui-${values.mode}`
const root = resolve(evidence, '../../../..')
const temporary = realpathSync(mkdtempSync(join(tmpdir(), 'tavro-question-tui-')))
const cwd = join(temporary, 'workspace')
const config = join(temporary, 'config')
mkdirSync(cwd)
mkdirSync(config)
const receipt = {
  recordedAt: new Date().toISOString(),
  passed: false,
  synthetic: true,
  mode: values.mode,
  viewport: { cols: 120, rows: 40 },
  cases: [],
  requests: [],
  writes: [],
  setupKeys: [],
  cleanup: { ptyExited: false, serverClosed: false, temporaryRemoved: false }
}
const options = ['Alpha', 'Beta', 'Gamma', 'Delta'].map((label) => ({
  label,
  description: `${label} fixture option`
}))
const question = (name, multiSelect = false) => ({
  question: name,
  header: 'Fixture',
  multiSelect,
  options
})
const cases = [
  {
    id: 'free-text',
    questions: [question('Fixture free text')],
    selections: [{ indices: [], other: 'synthetic custom answer' }],
    expected: ['synthetic custom answer']
  },
  {
    id: 'multi-three',
    questions: [question('Fixture multiple choices', true)],
    selections: [{ indices: [0, 1, 2] }],
    expected: ['Alpha', 'Beta', 'Gamma']
  },
  {
    id: 'two-questions',
    questions: [question('Fixture first question'), question('Fixture second question', true)],
    selections: [{ indices: [1] }, { indices: [0, 2] }],
    expected: ['Beta', 'Alpha', 'Gamma']
  }
]
let terminal
let terminalExited
let output = ''
let screen = ''
const emulator = new xterm.Terminal({ cols: receipt.viewport.cols, rows: receipt.viewport.rows })
let completedCases = 0
let server
const pendingResults = new Map()
const subscribers = new Set()
const startedAt = performance.now()
const elapsed = () => Math.round((performance.now() - startedAt) * 100) / 100
const notify = () => {
  for (const listener of subscribers) {
    listener()
  }
}
let deadlineExpired = false
const deadline = setTimeout(() => {
  deadlineExpired = true
  notify()
}, 50_000)

async function until(predicate, label, timeoutMs = 15_000) {
  if (predicate()) {
    return
  }
  await new Promise((resolveWait, reject) => {
    const timer = setTimeout(() => {
      subscribers.delete(check)
      reject(new Error(`Timed out waiting for ${label}`))
    }, timeoutMs)
    const check = () => {
      if (deadlineExpired) {
        clearTimeout(timer)
        subscribers.delete(check)
        reject(
          new Error(
            'Reached the 50-second fixture deadline; cleaning up before the 60-second process limit'
          )
        )
        return
      }
      if (!predicate()) {
        return
      }
      clearTimeout(timer)
      subscribers.delete(check)
      resolveWait()
    }
    subscribers.add(check)
    check()
  })
}

function streamResponse(response, example, index) {
  const content = example
    ? { type: 'tool_use', id: `toolu_fixture_${index}`, name: 'AskUserQuestion', input: {} }
    : { type: 'text', text: '' }
  const events = [
    {
      type: 'message_start',
      message: {
        id: `msg_fixture_${index}`,
        type: 'message',
        role: 'assistant',
        model: 'claude-sonnet-4-6',
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: 100, output_tokens: 1 }
      }
    },
    { type: 'content_block_start', index: 0, content_block: content },
    {
      type: 'content_block_delta',
      index: 0,
      delta: example
        ? {
            type: 'input_json_delta',
            partial_json: JSON.stringify({ questions: example.questions })
          }
        : { type: 'text_delta', text: 'Synthetic fixture complete.' }
    },
    { type: 'content_block_stop', index: 0 },
    {
      type: 'message_delta',
      delta: { stop_reason: example ? 'tool_use' : 'end_turn', stop_sequence: null },
      usage: { output_tokens: 50 }
    },
    { type: 'message_stop' }
  ]
  response.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'request-id': `req_fixture_${index}`
  })
  for (const event of events) {
    response.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`)
  }
  response.end()
}

try {
  assert.equal(
    process.platform,
    'darwin',
    'This local fixture uses macOS sandbox-exec to prohibit external networking.'
  )
  const runtime = join(temporary, 'delivery-runtime.mjs')
  execFileSync(
    process.execPath,
    [join(evidence, 'verify-delivery.mjs'), '--runtime-output', runtime],
    { cwd: root, timeout: 15_000, stdio: 'pipe' }
  )
  const api = await import(pathToFileURL(runtime).href)
  receipt.sources = JSON.parse(readFileSync(`${runtime}.json`, 'utf8'))
  receipt.cliVersion = execFileSync(values.claude, ['--version'], {
    encoding: 'utf8',
    timeout: 5000
  }).trim()
  server = createServer(async (request, response) => {
    try {
      let body = ''
      for await (const chunk of request) {
        body += chunk
      }
      const payload = body ? JSON.parse(body) : {}
      receipt.requests.push({
        path: request.url,
        method: request.method,
        atMs: elapsed(),
        model: payload.model,
        tools: payload.tools?.map((tool) => tool.name),
        localFixtureCredential: request.headers['x-api-key'] === 'local-fixture-only'
      })
      if (request.url?.includes('count_tokens')) {
        response
          .writeHead(200, { 'Content-Type': 'application/json' })
          .end(JSON.stringify({ input_tokens: 100 }))
        return
      }
      if (request.method !== 'POST' || !request.url?.startsWith('/v1/messages')) {
        response.writeHead(404).end('Fixture endpoint not found')
        return
      }
      const toolResults =
        payload.messages?.flatMap((message) =>
          Array.isArray(message.content)
            ? message.content.filter((block) => block.type === 'tool_result')
            : []
        ) ?? []
      for (const result of toolResults) {
        if (!pendingResults.has(result.tool_use_id)) {
          pendingResults.set(result.tool_use_id, result)
        }
      }
      while (pendingResults.has(`toolu_fixture_${completedCases}`)) {
        completedCases++
      }
      streamResponse(response, cases[completedCases], completedCases)
      notify()
    } catch (error) {
      receipt.serverError = error.stack
      response.writeHead(500).end('Synthetic fixture failed')
      notify()
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const port = server.address().port
  const protectedPaths = [
    join(homedir(), '.claude'),
    join(homedir(), '.claude.json'),
    join(homedir(), 'Library/Keychains'),
    '/Library/Keychains'
  ]
  const blockedCanary = join(temporary, 'blocked-canary.txt')
  writeFileSync(blockedCanary, 'synthetic isolation canary')
  const protectedFilters = [...protectedPaths, blockedCanary]
    .map((path) => `(subpath ${JSON.stringify(path)})`)
    .join(' ')
  const policy = `(version 1)
    (allow default)
    (deny network*)
    (allow network-outbound (remote ip "localhost:${port}"))
    (deny file-read* file-write* ${protectedFilters})
    (deny file-read* file-write* (regex #${JSON.stringify(`^${homedir()}/[.]claude[.]json`)}))
    (deny mach-lookup (global-name-regex "^com[.]apple[.]securityd"))`
  receipt.networkPolicy = policy
  receipt.protectedPaths = protectedPaths
  const env = {
    PATH: '/opt/homebrew/bin:/usr/bin:/bin',
    TERM: 'xterm-256color',
    LANG: 'en_US.UTF-8',
    TMPDIR: temporary,
    CLAUDE_CONFIG_DIR: config,
    ANTHROPIC_BASE_URL: `http://127.0.0.1:${port}`,
    ANTHROPIC_API_KEY: 'local-fixture-only',
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
    DISABLE_AUTOUPDATER: '1'
  }
  execFileSync(
    '/usr/bin/sandbox-exec',
    [
      '-p',
      policy,
      process.execPath,
      '-e',
      `
    const { readFileSync } = require('node:fs');
    try { readFileSync(process.argv[1]); process.exit(2); }
    catch (error) { if (error.code !== 'EPERM' && error.code !== 'EACCES') throw error; }
  `,
      blockedCanary
    ],
    { cwd, env, timeout: 5000, stdio: 'pipe' }
  )
  receipt.sandboxPreflight =
    'Policy compiled; same file-read deny rule blocked a synthetic canary without reading personal files.'
  const cliArgs = [
    ...(values.mode === 'bare' ? ['--bare'] : []),
    '--permission-mode',
    'plan',
    '--tools',
    'AskUserQuestion',
    '--strict-mcp-config',
    '--mcp-config',
    '{"mcpServers":{}}',
    '--disable-slash-commands',
    '--no-chrome',
    '--setting-sources',
    '',
    '--model',
    'claude-sonnet-4-6',
    '--system-prompt',
    'Run the synthetic local AskUserQuestion fixture.',
    'Ask the fixture questions now.'
  ]
  receipt.cliArgs = cliArgs
  receipt.environmentKeys = Object.keys(env)
  terminal = pty.spawn('/usr/bin/sandbox-exec', ['-p', policy, values.claude, ...cliArgs], {
    name: 'xterm-256color',
    cols: receipt.viewport.cols,
    rows: receipt.viewport.rows,
    cwd,
    env
  })
  receipt.pid = terminal.pid
  terminalExited = new Promise((resolveExit) =>
    terminal.onExit((exit) => {
      receipt.cleanup.ptyExited = true
      receipt.exit = exit
      notify()
      resolveExit()
    })
  )
  terminal.onData((data) => {
    output += data
    emulator.write(data, () => {
      screen = Array.from(
        { length: emulator.rows },
        (_, index) =>
          emulator.buffer.active
            .getLine(emulator.buffer.active.viewportY + index)
            ?.translateToString(true) ?? ''
      ).join('\n')
      notify()
    })
  })
  emulator.onData((data) => terminal.write(data))
  const setup = async () => {
    const handled = new Set()
    while (!screen.includes('Fixture free text')) {
      await until(
        () =>
          receipt.cleanup.ptyExited ||
          screen.includes('Fixture free text') ||
          [
            ['theme', /Choose the text style|Choose a theme|Select a theme/i],
            ['security-notes', /Security notes:[\s\S]*Press Enter to continue/i],
            ['trust', /trust.*folder|trust.*files.*folder/i],
            ['api-key', /Do you want to use this API key/i]
          ].some(([name, pattern]) => !handled.has(name) && pattern.test(screen)),
        'initial question or isolated setup'
      )
      assert.equal(receipt.cleanup.ptyExited, false, 'Claude exited before the first question')
      const text = screen
      const action = [
        ['theme', /Choose the text style|Choose a theme|Select a theme/i, '\r'],
        ['security-notes', /Security notes:[\s\S]*Press Enter to continue/i, '\r'],
        ['trust', /trust.*folder|trust.*files.*folder/i, '\x1b[B'],
        ['api-key', /Do you want to use this API key/i, '\x1b[A']
      ].find(([name, pattern]) => !handled.has(name) && pattern.test(text))
      if (action) {
        handled.add(action[0])
        if (action[0] === 'trust') {
          assert.ok(text.includes(cwd), 'Only trust the empty temporary fixture workspace')
        }
        receipt.setupKeys.push({ screen: action[0], data: action[2], atMs: elapsed(), text })
        await wait(500)
        terminal.write(action[2])
        if (action[0] === 'trust' || action[0] === 'api-key') {
          await until(() => /❯\s+Yes/.test(screen), `${action[0]} affirmative selection`, 5000)
          receipt.setupKeys.at(-1).selectedScreen = screen
          await wait(100)
          terminal.write('\r')
        }
      }
    }
  }
  await setup()
  api.setTransport('claude-real-tui', async (data) => {
    receipt.writes.push({ data, hex: Buffer.from(data).toString('hex'), atMs: elapsed() })
    terminal.write(data)
    return true
  })
  for (let index = 0; index < cases.length; index++) {
    const example = cases[index]
    await until(() => screen.includes(example.questions[0].question), `${example.id} rendered`)
    await wait(100)
    const groups = api.buildAskAnswerKeys({ questions: example.questions }, example.selections)
    const sentAt = elapsed()
    const deliveries = []
    const handle = api.sendNativeChatAskAnswer('claude-real-tui', groups, (accepted) =>
      deliveries.push(accepted)
    )
    await handle.settled
    await until(() => pendingResults.has(`toolu_fixture_${index}`), `${example.id} tool result`)
    const result = pendingResults.get(`toolu_fixture_${index}`)
    const record = {
      id: example.id,
      groups,
      estimateMs: handle.settleAfterMs,
      sentAtMs: sentAt,
      receivedAtMs: elapsed(),
      deliveries,
      outcome: await handle.outcome,
      result
    }
    receipt.cases.push(record)
    assert.notEqual(result.is_error, true)
    assert.deepEqual(deliveries, [true])
    for (const expected of example.expected) {
      assert.ok(
        JSON.stringify(result.content).includes(expected),
        `${example.id} result missing ${expected}`
      )
    }
  }
  api.removeTransport('claude-real-tui')
  receipt.passed = true
} catch (error) {
  receipt.error = error.stack
} finally {
  clearTimeout(deadline)
  if (terminal && !receipt.cleanup.ptyExited) {
    terminal.kill('SIGTERM')
    await Promise.race([terminalExited, wait(2000)])
    if (!receipt.cleanup.ptyExited) {
      terminal.kill('SIGKILL')
      await Promise.race([terminalExited, wait(2000)])
    }
  }
  if (server?.listening) {
    server.closeAllConnections()
    await new Promise((resolveClose) => server.close(resolveClose))
    receipt.cleanup.serverClosed = true
  }
  receipt.toolResults = [...pendingResults.values()]
  writeFileSync(join(evidence, `${evidencePrefix}-output.txt`), stripVTControlCharacters(output))
  writeFileSync(join(evidence, `${evidencePrefix}-final-screen.txt`), screen)
  emulator.dispose()
  rmSync(temporary, { recursive: true, force: true })
  receipt.cleanup.temporaryRemoved = true
  writeFileSync(join(evidence, `${evidencePrefix}.json`), `${JSON.stringify(receipt, null, 2)}\n`)
}
console.log(
  JSON.stringify({
    passed: receipt.passed,
    cases: receipt.cases.map(({ id, outcome }) => ({ id, outcome })),
    requests: receipt.requests.length,
    cleanup: receipt.cleanup,
    error: receipt.error
  })
)
if (!receipt.passed) {
  process.exitCode = 1
}
