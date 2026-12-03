import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { getElectronIsolatedKeychainArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args.ts'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown.ts'
import {
  createStructuredAgentSessionOperationId,
  structuredAgentSessionCreateFingerprint
} from '../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation.ts'
import { createCodeThemeFixture } from '../2026-11-28-code-themes-conversations/code-theme-fixture.ts'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes.ts'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime.ts'
import { signedPickerControls } from '../2026-12-01-model-picker-fidelity/signed-picker-controls.mts'
import { sourceRoute } from '../2026-12-01-model-picker-fidelity/signed-picker-fixture.mts'

const [build, destination] = process.argv.slice(2)
assert.ok(
  build?.endsWith('.app') && destination,
  'Supply a built Tavro.app and an evidence directory.'
)
const evidence = path.resolve(destination)
mkdirSync(evidence, { recursive: true })
const executable = path.resolve(build, 'Contents/MacOS/Tavro')
assert.ok(existsSync(executable))
const temporary = mkdtempSync('/private/tmp/dravion-code-theme-')
const profile = path.join(temporary, 'profile')
const tracker = createOwnedProcessTracker(temporary)
const sources = [
  { app: 'codex', id: 'provider-one', name: '本地提供方一', model: 'gpt-5.4', effort: 'low' },
  { app: 'codex', id: 'provider-two', name: '本地提供方二', model: 'gpt-5.5', effort: 'high' }
] as const
const prompt = '请原样回复：两次发送验证。'
const acceptedText = '提供方二已收到同一条消息。'
const refusedText = 'Provider one refused the message before accepting it.'
const calls: {
  source: string
  model: string
  effort: string
  userText: string
  wireTextSha256: string
  status: number
  clientMessageId: string
}[] = []
const record: Record<string, unknown> = {
  passed: false,
  prompt,
  calls,
  viewport: { width: 1440, height: 960 },
  startedAt: new Date().toISOString()
}
const keepAlive = setInterval(() => {}, 1000)
let app: ElectronApplication | undefined
let page: Page | undefined
let failure: unknown
let readFailureHistory: (() => Promise<unknown>) | undefined
const server = createServer(async (req, res) => {
  const source = sources.find((s) => req.url?.startsWith('/' + s.id + '/v1/'))
  if (!source) return void res.writeHead(404).end()
  if (req.method === 'GET' && req.url?.endsWith('/models')) {
    return void res
      .writeHead(200, { 'content-type': 'application/json' })
      .end(JSON.stringify({ data: [{ id: source.model, display_name: source.model }] }))
  }
  if (req.method !== 'POST' || !req.url?.endsWith('/responses'))
    return void res.writeHead(404).end()
  const parts = []
  for await (const chunk of req) parts.push(chunk)
  const body = JSON.parse(Buffer.concat(parts).toString())
  const status = source === sources[0] ? 403 : 200
  const userText = body.text === prompt || body.text.endsWith('\n\n' + prompt) ? prompt : ''
  calls.push({
    source: source.id,
    model: body.model,
    effort: body.effort,
    userText,
    wireTextSha256: createHash('sha256').update(body.text).digest('hex'),
    status,
    clientMessageId: body.clientMessageId
  })
  res
    .writeHead(status, { 'content-type': 'application/json' })
    .end(JSON.stringify({ message: status === 403 ? refusedText : acceptedText }))
})

function configureCli() {
  const cli = path.join(temporary, 'codex-scripted-cli.mjs')
  let original = readFileSync(cli, 'utf8')
  const change = (from: string, to: string) => {
    assert.equal(original.split(from).length, 2, from)
    original = original.replace(from, () => to)
  }
  change("case 'thread/resume':", "case 'thread/resume':\n    case 'thread/fork':")
  change(
    "model: 'lane-model' })",
    "model: frame.params?.model ?? 'lane-model', modelProvider: frame.params?.modelProvider ?? 'openai' })"
  )
  change(
    'async function runTurn(clientUserMessageId) {',
    'async function runTurn(clientUserMessageId, answer, input) {'
  )
  change('content: [] }', "content: input.map(part => ({ type: 'text', text: part.text })) }")
  change("  delta('Guest codex ')", '  delta(answer)')
  change("  delta('reply.')", '')
  change("text: 'Guest codex reply.'", 'text: answer')
  change(
    '  const answered = new Promise((resolve) => {',
    "  if (answer) return endTurn('completed')\n  const answered = new Promise((resolve) => {"
  )
  change(
    "createInterface({ input: process.stdin }).on('line', (line) => {",
    "createInterface({ input: process.stdin }).on('line', async (line) => {"
  )
  change(
    "    case 'turn/start':",
    `    case 'turn/start':
      const config = process.argv.find(value => value.includes('base_url='))
      const base = config?.match(/base_url=("[^"]+")/)?.[1]
      if (!base) throw new Error('Missing provider URL in actual CLI launch')
      const url = new URL(JSON.parse(base) + '/responses')
      if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1') throw new Error('Unexpected provider origin')
      const input = frame.params.input
      const response = await fetch(url, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({
        model:frame.params.model ?? frame.params.collaborationMode?.settings?.model, effort:frame.params.effort,
        text:input.filter(part => part.type === 'text').map(part => part.text).join(''), clientMessageId:frame.params.clientUserMessageId
      })})
      const received = await response.json()
      if (!response.ok) return send({id:frame.id,error:{code:-32600,message:received.message}})
`
  )
  change(
    'return void runTurn(frame.params.clientUserMessageId)',
    'return void runTurn(frame.params.clientUserMessageId, received.message, input)'
  )
  writeFileSync(cli, original)
}

try {
  await new Promise<void>((resolve, reject) =>
    server.once('error', reject).listen(0, '127.0.0.1', resolve)
  )
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const alias = path.join(temporary, 'Fixture.app')
  mkdirSync(path.join(alias, 'Contents/MacOS'), { recursive: true })
  symlinkSync(executable, path.join(alias, 'Contents/MacOS/Dravion'))
  symlinkSync(path.resolve(build, 'Contents/Resources'), path.join(alias, 'Contents/Resources'))
  const fixture = createCodeThemeFixture(process.cwd(), alias, temporary)
  const metadata = path.join(profile, 'orca-data.json')
  const state = JSON.parse(readFileSync(metadata, 'utf8'))
  state.settings.theme = 'light'
  // Routed chats resolve the standard command on the isolated PATH.
  delete state.settings.agentCmdOverrides.codex
  for (const [agent, environment] of Object.entries(state.settings.agentDefaultEnv)) {
    state.settings.agentDefaultEnv[agent] = Object.fromEntries(
      Object.entries(environment as Record<string, string>).map(([key, value]) => [
        key.replace(/^ORCA_/, 'TAVRO_'),
        value
      ])
    )
    const launcher = path.join(temporary, 'bin', agent)
    writeFileSync(launcher, readFileSync(launcher, 'utf8').replaceAll('ORCA_', 'TAVRO_'), {
      mode: 0o700
    })
  }
  writeFileSync(path.join(profile, 'tavro-data.json'), JSON.stringify(state))
  rmSync(metadata)
  const db = new DatabaseSync(fixture.databasePath)
  try {
    db.exec('DELETE FROM providers WHERE category IS NULL')
    const add = db.prepare('INSERT INTO providers VALUES (?,?,?,?,?,?,?,?)')
    for (const [index, s] of sources.entries()) {
      const base = 'http://127.0.0.1:' + address.port + '/' + s.id + '/v1'
      const config = [
        'model=' + JSON.stringify(s.model),
        'model_provider="fixture"',
        '[model_providers.fixture]',
        'base_url=' + JSON.stringify(base),
        'wire_api="responses"'
      ].join('\n')
      const settings = {
        auth: { OPENAI_API_KEY: 'isolated-fixture' },
        config,
        modelCatalog: {
          models: [
            { id: s.model, displayName: s.model, reasoningLevels: ['low', 'medium', 'high'] }
          ]
        }
      }
      add.run(s.id, s.app, s.name, 0, index + 1, index + 1, JSON.stringify(settings), null)
    }
  } finally {
    db.close()
  }
  configureCli()
  app = await _electron.launch({
    executablePath: executable,
    args: [
      ...getElectronIsolatedKeychainArgs(),
      '-ApplePersistenceIgnoreState',
      'YES',
      '--user-data-dir=' + profile
    ],
    env: {
      ...fixture.env,
      TAVRO_USER_DATA_PATH: profile,
      TAVRO_AGENT_CACHE_DIR: path.join(profile, 'agent-cache'),
      TAVRO_BACKGROUND_LAUNCH: '1',
      TAVRO_E2E_HEADLESS: '1',
      NODE_ENV: 'development'
    },
    timeout: 45_000
  })
  const info = await app.evaluate(({ app, BrowserWindow }) => ({
    version: app.getVersion(),
    home: app.getPath('home'),
    hidden: BrowserWindow.getAllWindows().every((w) => !w.isVisible())
  }))
  assert.equal(info.home, fixture.isolation.isolatedHome)
  assert.equal(info.hidden, true)
  record.launch = {
    version: info.version,
    asarSha256: createHash('sha256')
      .update(readFileSync(path.resolve(build, 'Contents/Resources/app.asar')))
      .digest('hex'),
    hidden: info.hidden,
    isolatedHome: true
  }
  page = await app.firstWindow()
  page.setDefaultTimeout(9_000)
  await page.setViewportSize({ width: 1440, height: 960 })
  const runtime = await createCodeThemeRuntime(page, temporary, evidence)
  const sessionId = randomUUID()
  readFailureHistory = () => runtime.history(sessionId)
  const worktree = runtime.workspace
  const created = await runtime.rpc<{ ok: boolean }>('agentSession.create', {
    worktree,
    agent: 'codex',
    envelope: {
      sessionId,
      expectedRuntimeFence: null,
      clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
      payloadFingerprint: structuredAgentSessionCreateFingerprint({
        sessionId,
        worktree,
        agent: 'codex'
      })
    }
  })
  assert.equal(created.ok, true)
  await expect
    .poll(async () => (await runtime.tabs()).some((t) => t.sessionId === sessionId))
    .toBe(true)
  const tab = (await runtime.tabs()).find((t) => t.sessionId === sessionId)!
  await runtime.activate(tab)
  const pane = runtime.pane(tab)
  const controls = signedPickerControls(page, runtime, tab, evidence)
  const selection = async (s: (typeof sources)[number]) => {
    await controls.openSources()
    await controls.sourceButton(s).click()
    await expect(controls.dialog.locator('[data-source-client]').first()).toBeHidden()
    if (!(await controls.search.isVisible())) {
      await pane.getByRole('button', { name: /^模型/ }).click()
      await expect(controls.search).toBeVisible()
    }
    await controls.search.fill(s.model)
    await controls.modelRow({ displayName: s.model }).click()
    await expect
      .poll(async () => (await runtime.selection(sessionId)).route)
      .toMatchObject(sourceRoute(s, { id: s.model }))
    await controls.search.clear()
    const stop = page!.locator('[data-effort-level="' + s.effort + '"]')
    if (!(await stop.isVisible()))
      await controls.modelMenu.getByRole('button', { name: '关于思考等级', exact: true }).click()
    await stop.click()
    await controls.assertRoute(sourceRoute(s, { id: s.model }, s.effort))
    await page!.keyboard.press('Escape')
    if (await controls.dialog.count()) await controls.closeMenu()
  }
  const shot = async (name: string) => {
    const bounds = await pane.boundingBox()
    const send = await pane.getByRole('button', { name: '发送', exact: true }).boundingBox()
    assert.ok(bounds && send)
    await page!.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
    await page!.screenshot({
      path: path.join(evidence, name + '.png'),
      animations: 'disabled',
      clip: { ...bounds, height: Math.ceil(send.y + send.height + 8 - bounds.y) }
    })
  }
  await selection(sources[0])
  await controls.editor.fill(prompt)
  await pane.getByRole('button', { name: '发送', exact: true }).click()
  await expect.poll(() => calls.length, { timeout: 15_000 }).toBe(1)
  await expect.poll(async () => (await runtime.selection(sessionId)).canChange).toBe(true)
  const card = pane
    .locator('[data-queued-message-state="returned"], [data-native-chat-message-id]')
    .filter({ hasText: prompt })
    .filter({ has: pane.page().getByRole('button', { name: /^(重试|发送)$/ }) })
  await expect(card).toHaveCount(1, { timeout: 12_000 })
  const cardId =
    (await card.getAttribute('data-queued-message-id')) ??
    (await card.getAttribute('data-native-chat-message-id'))
  assert.ok(cardId)
  record.failureCard = { id: cardId, caption: await card.innerText() }
  await shot('01-provider-one-refused')
  await selection(sources[1])
  assert.equal(
    (await card.getAttribute('data-queued-message-id')) ??
      (await card.getAttribute('data-native-chat-message-id')),
    cardId
  )
  assert.equal(calls.length, 1)
  await shot('02-provider-two-selected')
  await card.getByRole('button', { name: /^(重试|发送)$/ }).click()
  await expect(pane.getByText(acceptedText, { exact: true })).toBeVisible({ timeout: 15_000 })
  await expect.poll(async () => (await runtime.history(sessionId)).working).toBe(false)
  assert.deepEqual(
    calls.map(({ source, model, effort, userText, status }) => ({
      source,
      model,
      effort,
      userText,
      status
    })),
    sources.map((s, i) => ({
      source: s.id,
      model: s.model,
      effort: s.effort,
      userText: prompt,
      status: i === 0 ? 403 : 200
    }))
  )
  await expect(card).toHaveCount(0)
  const visiblePrompts = pane.getByText(prompt, { exact: true })
  await expect(visiblePrompts).toHaveCount(1)
  await expect(visiblePrompts).toBeVisible()
  await shot('03-provider-two-replied')
  const history = await runtime.history(sessionId)
  record.sessionId = sessionId
  record.promptSha256 = createHash('sha256').update(prompt).digest('hex')
  record.visibleUserMessages = await visiblePrompts.count()
  const attempts = history.submissions.map((send) => ({
    id: send.clientMessageId,
    state: send.dispatchState,
    cardId: send.queuedMessageId ?? send.keptAsQueuedMessageId
  }))
  assert.equal(cardId, calls[0].clientMessageId)
  assert.notEqual(calls[1].clientMessageId, cardId)
  assert.deepEqual(attempts, [
    { id: calls[0].clientMessageId, state: 'rejected', cardId },
    { id: calls[1].clientMessageId, state: 'accepted', cardId }
  ])
  record.attempts = attempts
  record.acceptedReply = acceptedText
  record.hiddenAtCompletion = await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows().every((w) => !w.isVisible())
  )
  assert.equal(record.hiddenAtCompletion, true)
  record.passed = true
} catch (error) {
  failure = error
  record.failure = String(error)
  if (readFailureHistory) record.failureHistory = await readFailureHistory().catch(() => undefined)
  const reports = path.join(temporary, 'provider-reports')
  if (existsSync(reports))
    record.cliMethods = readdirSync(reports)
      .filter((name) => name.endsWith('.json'))
      .map((name) => {
        const data = JSON.parse(readFileSync(path.join(reports, name), 'utf8'))
        return { name, methods: data.methods }
      })
  if (page && !page.isClosed()) {
    const details = page.getByText('详情', { exact: true }).first()
    if (await details.isVisible()) await details.click({ timeout: 1200 }).catch(() => {})
    record.visibleText = await page
      .locator('body')
      .ariaSnapshot({ timeout: 3000 })
      .catch(() => undefined)
    await page
      .screenshot({ path: path.join(evidence, 'failure.png'), timeout: 4000 })
      .catch(() => {})
  }
} finally {
  const errors: string[] = []
  if (app)
    await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile }).catch((error) =>
      errors.push(String(error))
    )
  if (server.listening)
    await new Promise<void>((resolve) => {
      server.close(() => resolve())
      server.closeAllConnections()
    })
  const cleanup = await tracker.cleanup(profile).catch((error) => {
    errors.push(String(error))
    return null
  })
  record.cleanup = {
    appProcessesRemaining: cleanup?.remaining.length,
    processesObserved: cleanup?.observed.length,
    serverClosed: !server.listening,
    errors
  }
  rmSync(temporary, { recursive: true, force: true })
  record.temporaryRemoved = !existsSync(temporary)
  if (errors.length) {
    record.passed = false
    failure ??= new Error(errors.join('\n'))
  }
  writeFileSync(path.join(evidence, 'result.json'), JSON.stringify(record, null, 2) + '\n')
  clearInterval(keepAlive)
}
if (failure) throw failure
console.log(JSON.stringify({ passed: record.passed, calls, cleanup: record.cleanup }))
