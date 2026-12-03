import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { createCodeThemeFixture } from '../2026-11-28-code-themes-conversations/code-theme-fixture.ts'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime.ts'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes.ts'
import { createPickerNativeHistory } from '../2026-11-28-model-picker-repair/picker-electron-runtime.ts'
import { getElectronIsolatedKeychainArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args.ts'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown.ts'

const [build, destination] = process.argv.slice(2)
assert.ok(
  build?.endsWith('.app') && destination,
  'Supply a Tavro .app and a new evidence directory'
)
mkdirSync(destination)
const temporary = mkdtempSync('/private/tmp/dravion-code-theme-')
const profile = path.join(temporary, 'profile')
const rawTurns = path.join(temporary, 'native-turns.jsonl')
const tracker = createOwnedProcessTracker(temporary)
const record: Record<string, unknown> = { passed: false }
const keepAlive = setInterval(() => {}, 1_000)
const gpt = { id: 'gpt-6.1-sol', name: 'GPT-6.1-Sol' }
const prompt = 'Native effort and speed fixture'
const executable = path.resolve(build, 'Contents/MacOS/Tavro')
let app: ElectronApplication | undefined
let page: Page | undefined
let failure: unknown

function configureCli() {
  const cli = path.join(temporary, 'codex-scripted-cli.mjs')
  let source = readFileSync(cli, 'utf8')
  function replaceOnce(from: string, to: string) {
    assert.equal(source.split(from).length, 2)
    source = source.replace(from, to)
  }
  const discovered = {
    model: gpt.id,
    displayName: gpt.name,
    defaultReasoningEffort: 'low',
    supportedReasoningEfforts: ['low', 'medium', 'high'].map((reasoningEffort) => ({
      reasoningEffort
    })),
    serviceTiers: [{ id: 'fast', name: 'Fast' }]
  }
  replaceOnce(
    'supportedReasoningEfforts: []\n          }',
    'supportedReasoningEfforts: []\n          }, '.concat(JSON.stringify(discovered))
  )
  replaceOnce("model: 'lane-model' })", "model: frame.params?.model ?? 'lane-model' })")
  replaceOnce(
    'async function runTurn(clientUserMessageId) {',
    'async function runTurn(clientUserMessageId, finishWithoutApproval = false) {'
  )
  replaceOnce(
    '  const answered = new Promise((resolve) => {',
    "  if (finishWithoutApproval) return endTurn('completed')\n  const answered = new Promise((resolve) => {"
  )
  replaceOnce(
    '      return void runTurn(frame.params.clientUserMessageId)',
    [
      '      if (JSON.stringify(frame.params.input).includes('.concat(
        JSON.stringify(prompt),
        ')) {'
      ),
      '        appendFileSync('.concat(JSON.stringify(rawTurns), ', line + "\\n")'),
      '        return void runTurn(frame.params.clientUserMessageId, true)',
      '      }',
      '      return void runTurn(frame.params.clientUserMessageId)'
    ].join('\n')
  )
  writeFileSync(cli, "import { appendFileSync } from 'node:fs'\n".concat(source))
  writeFileSync(rawTurns, '')
}

try {
  // Only the old setup helper sees a disposable alias. Launch the supplied signed binary directly.
  const alias = path.join(temporary, 'Fixture Setup.app')
  mkdirSync(path.join(alias, 'Contents/MacOS'), { recursive: true })
  symlinkSync(executable, path.join(alias, 'Contents/MacOS/Dravion'))
  symlinkSync(path.resolve(build, 'Contents/Resources'), path.join(alias, 'Contents/Resources'))
  const fixture = createCodeThemeFixture(process.cwd(), alias, temporary)
  const data = JSON.parse(readFileSync(path.join(profile, 'orca-data.json'), 'utf8'))
  assert.equal(data.settings.agentCmdOverrides.codex, path.join(temporary, 'bin/codex'))
  assert.equal(fixture.isolation.env.PATH, process.env.PATH)
  configureCli()

  app = await _electron.launch({
    executablePath: executable,
    args: [
      ...getElectronIsolatedKeychainArgs(),
      '-ApplePersistenceIgnoreState',
      'YES',
      '--user-data-dir='.concat(profile)
    ],
    env: {
      ...fixture.isolation.env,
      WORKBUDDY_APP_PATH: path.join(temporary, 'missing-workbuddy.app'),
      TAVRO_BACKGROUND_LAUNCH: '1',
      TAVRO_E2E_HEADLESS: '1',
      ORCA_BACKGROUND_LAUNCH: '1',
      ORCA_E2E_HEADLESS: '1',
      NODE_ENV: 'development'
    },
    timeout: 45_000
  })
  const launch = await app.evaluate(({ app, BrowserWindow }) => ({
    version: app.getVersion(),
    home: app.getPath('home'),
    hidden: BrowserWindow.getAllWindows().every((window) => !window.isVisible())
  }))
  assert.equal(launch.home, fixture.isolation.isolatedHome)
  assert.equal(launch.hidden, true)
  record.launch = launch
  const renderer = await app.firstWindow()
  page = renderer
  renderer.setDefaultTimeout(15_000)
  await renderer.setViewportSize({ width: 1440, height: 960 })

  const runtime = await createCodeThemeRuntime(renderer, temporary, destination)
  const { tab, sessionId } = await createPickerNativeHistory(runtime)
  const assertNative = async () => assert.equal((await runtime.selection(sessionId)).route, null)
  const options = async () =>
    (await runtime.rpc<{ current: Record<string, unknown> }>('agentSession.options', { sessionId }))
      .current
  const pane = runtime.pane(tab)
  const dialog = renderer.getByRole('dialog')
  const search = dialog.getByRole('combobox')
  const slider = dialog.getByRole('slider', { name: '思考等级', exact: true })
  const lightning = dialog.getByRole('button', { name: '快速', exact: true })
  const openModels = async () => {
    await pane.getByRole('button', { name: /^模型/ }).click()
    await expect(search).toBeVisible()
  }
  const closeMenu = async () => {
    await renderer.mouse.move(1, 1)
    await expect(renderer.locator('[data-slot="tooltip-content"]')).toHaveCount(0)
    await renderer.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }
  const chooseEffort = async (effort: string, label: string) => {
    await dialog.locator('[data-effort-level="'.concat(effort, '"]')).click()
    await expect(slider).toHaveAttribute('aria-valuetext', label)
    await expect.poll(async () => (await options()).effort).toBe(effort)
    await assertNative()
  }
  const setFast = async (enabled: boolean) => {
    await expect(lightning).toBeEnabled()
    await expect(lightning).toHaveAttribute('aria-pressed', String(!enabled))
    await lightning.click()
    await expect(lightning).toHaveAttribute('aria-pressed', String(enabled))
    await expect(lightning.locator('svg')).toHaveAttribute(
      'fill',
      enabled ? 'currentColor' : 'none'
    )
    await expect.poll(async () => (await options()).serviceTier).toBe(enabled ? 'fast' : 'default')
    await assertNative()
  }
  const readFrames = () => readFileSync(rawTurns, 'utf8').trim().split('\n').filter(Boolean)
  const send = async (step: number) => {
    await assertNative()
    await runtime.editor(tab).fill(prompt.concat(' ', String(step)))
    await pane.getByRole('button', { name: '发送', exact: true }).click()
    await expect.poll(() => readFrames().length, { timeout: 20_000 }).toBe(step)
    await expect.poll(async () => (await runtime.history(sessionId)).working).toBe(false)
    await assertNative()
  }

  await assertNative()
  await openModels()
  await search.fill(gpt.id)
  await dialog.getByRole('option').filter({ hasText: gpt.name }).click()
  await expect.poll(async () => (await options()).model).toBe(gpt.id)
  await search.clear()
  await assertNative()
  await chooseEffort('high', 'High')
  await setFast(true)
  await runtime.shot('native-fast-on')
  await closeMenu()
  await send(1)

  await openModels()
  // Low is the native CLI's declared default and is a real selectable level.
  await chooseEffort('low', 'Low')
  await setFast(false)
  await runtime.shot('native-fast-off')
  await closeMenu()
  await send(2)

  const frames = readFrames()
  const observed = frames.map((line) => {
    const frame = JSON.parse(line)
    assert.equal(frame.method, 'turn/start')
    const { model, effort, serviceTier, collaborationMode } = frame.params
    return {
      model: model ?? collaborationMode.settings.model,
      effort,
      serviceTier,
      reasoningEffort: collaborationMode.settings.reasoning_effort
    }
  })
  assert.deepEqual(observed, [
    { model: gpt.id, effort: 'high', serviceTier: 'fast', reasoningEffort: 'high' },
    { model: gpt.id, effort: 'low', serviceTier: 'default', reasoningEffort: 'low' }
  ])
  writeFileSync(path.join(destination, 'native-turn-start.jsonl'), readFileSync(rawTurns))
  record.turnStart = observed
  record.routeWasAlwaysNull = true
  record.passed = true
} catch (error) {
  failure = error
  record.failure = String(error)
  record.shell = await page
    ?.locator('body')
    .ariaSnapshot({ timeout: 3_000 })
    .catch(() => undefined)
  await page
    ?.screenshot({ path: path.join(destination, 'failure.png'), timeout: 5_000 })
    .catch(() => {})
} finally {
  try {
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile })
    }
  } finally {
    record.cleanup = await tracker.cleanup(profile)
    rmSync(temporary, { recursive: true, force: true })
    writeFileSync(
      path.join(destination, 'result.json'),
      JSON.stringify(record, null, 2).concat('\n')
    )
    clearInterval(keepAlive)
  }
}
if (failure) {
  throw failure
}
console.log(JSON.stringify({ passed: record.passed, evidence: destination }))
