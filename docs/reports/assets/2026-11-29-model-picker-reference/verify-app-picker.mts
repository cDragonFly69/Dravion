import assert from 'node:assert/strict'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { createCodeThemeFixture } from '../2026-11-28-code-themes-conversations/code-theme-fixture.ts'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime.ts'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes.ts'
import { captureConversationIdentity } from '../2026-11-28-code-themes-conversations/code-theme-conversations.ts'
import {
  createPickerNativeHistory,
  messageHistory,
  ORIGINAL_DRAFT
} from '../2026-11-28-model-picker-repair/picker-electron-runtime.ts'
import { getElectronIsolatedKeychainArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args.ts'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown.ts'

const [build, destination] = process.argv.slice(2)
assert.ok(
  build?.endsWith('.app') && destination,
  'Supply a Tavro .app and a new evidence directory'
)
const executable = path.resolve(build, 'Contents/MacOS/Tavro')
assert.ok(existsSync(executable), 'The selected bundle has no Tavro executable')
const evidence = path.resolve(destination)
assert.equal(existsSync(evidence), false, 'The evidence directory already exists')
mkdirSync(evidence, { recursive: true })

const temporary = mkdtempSync('/private/tmp/dravion-code-theme-')
const profile = path.join(temporary, 'profile')
const tracker = createOwnedProcessTracker(temporary)
const viewport = { width: 1440, height: 960 }
const record: Record<string, unknown> = { viewport, passed: false }
const checks: Record<string, unknown>[] = []
let app: ElectronApplication | undefined
let page: Page | undefined
let failure: unknown
const keepAlive = setInterval(() => {}, 1000)

const fixtureModel = { id: 'fixture-model', name: /定制 Codex/ }
const lane = { id: 'lane-model', name: /Lane model/i }
const levels = [
  { value: 'default', label: '默认', persisted: null },
  { value: 'low', label: 'Low', persisted: 'low' },
  { value: 'high', label: 'High', persisted: 'high' }
] as const
type Level = (typeof levels)[number]

try {
  // The old fixture still expects Dravion. Give only its preparation step a disposable alias.
  const fixtureBundle = path.join(temporary, 'Fixture Preparation.app')
  const executableDirectory = path.join(fixtureBundle, 'Contents/MacOS')
  mkdirSync(executableDirectory, { recursive: true })
  symlinkSync(executable, path.join(executableDirectory, 'Dravion'))
  symlinkSync(
    path.resolve(build, 'Contents/Resources'),
    path.join(fixtureBundle, 'Contents/Resources')
  )
  const fixture = createCodeThemeFixture(process.cwd(), fixtureBundle, temporary)
  // Exercise Fast through the same model/list response as the real CLI.
  const scriptedCli = path.join(temporary, 'codex-scripted-cli.mjs')
  const cliSource = readFileSync(scriptedCli, 'utf8')
  const laneEfforts = 'supportedReasoningEfforts: []'
  const laneWithFast = 'supportedReasoningEfforts: [], serviceTiers: [{ id: "fast", name: "Fast" }]'
  assert.equal(cliSource.split(laneEfforts).length, 2)
  writeFileSync(scriptedCli, cliSource.replace(laneEfforts, laneWithFast))

  app = await _electron.launch({
    executablePath: executable,
    args: [
      ...getElectronIsolatedKeychainArgs(),
      '-ApplePersistenceIgnoreState',
      'YES',
      `--user-data-dir=${fixture.profile}`
    ],
    env: {
      ...fixture.env,
      ORCA_BACKGROUND_LAUNCH: '1',
      ORCA_E2E_HEADLESS: '1',
      NODE_ENV: 'development'
    },
    timeout: 45_000
  })
  const launch = await app.evaluate(({ app, BrowserWindow }) => ({
    home: app.getPath('home'),
    version: app.getVersion(),
    hidden: BrowserWindow.getAllWindows().every((window) => !window.isVisible())
  }))
  record.launch = launch
  assert.equal(launch.hidden, true)
  assert.equal(launch.home, path.join(profile, 'home'))

  const renderer = await app.firstWindow()
  page = renderer
  renderer.setDefaultTimeout(15_000)
  await renderer.setViewportSize(viewport)
  const runtime = await createCodeThemeRuntime(renderer, temporary, evidence)
  const history = await createPickerNativeHistory(runtime)
  const { sessionId } = history
  const identity = await captureConversationIdentity(runtime, history.tab)
  const editor = runtime.editor(history.tab)
  const pane = runtime.pane(history.tab)
  const dialog = renderer.getByRole('dialog')
  const modelMenu = dialog.locator('[data-slot="model-picker"]')
  const searchBar = modelMenu.locator('[data-cmdk-input-wrapper]')
  const search = searchBar.getByRole('combobox', { name: '搜索模型', exact: true })
  const provider = dialog.getByRole('button', { name: 'Fixture Codex API 01', exact: true })
  const slider = dialog.getByRole('slider', { name: '思考', exact: true })
  const fast = modelMenu
    .getByRole('toolbar', { name: 'AI 提供商', exact: true })
    .getByRole('button', { name: '快速', exact: true })
  const refresh = { name: '刷新模型来源', exact: true }
  const requestOptions = () =>
    runtime.rpc<{ current: Record<string, unknown> }>('agentSession.options', { sessionId })
  const options = async () => (await requestOptions()).current
  const selection = () => runtime.selection(sessionId)
  const configuration = async () => ({ selection: await selection(), options: await options() })
  const modelRow = ({ name }: typeof fixtureModel) => modelMenu.getByRole('option', { name })
  const openModels = async () => {
    await pane.getByRole('button', { name: /^模型/ }).click()
    await expect(search).toBeVisible()
    await expect(dialog).not.toContainText(/CC\s*Switch/i)
  }
  const openSources = async () => {
    await pane.getByRole('button', { name: /^API/ }).click()
    await expect(dialog.getByRole('combobox')).toHaveCount(0)
    await expect(provider).toBeVisible()
    await expect(dialog).not.toContainText(/CC\s*Switch/i)
    await dialog.getByRole('button', refresh).click()
  }
  const closeMenu = async () => {
    await renderer.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }
  const selectModel = async (model: typeof fixtureModel) => {
    const row = modelRow(model)
    await row.click()
    await expect(row).toHaveAttribute('aria-current', 'true')
    await expect.poll(async () => (await selection()).route?.model).toBe(model.id)
    await expect.poll(async () => (await options()).model).toBe(model.id)
  }
  const assertSavedLevel = async (level: Level) => {
    await expect.poll(async () => (await selection()).route?.effort ?? null).toBe(level.persisted)
    if (level.persisted) {
      await expect.poll(async () => (await options()).effort).toBe(level.persisted)
    }
    await expect(slider).toHaveAttribute('aria-valuetext', level.label)
  }
  const textPoint = async (level: Level) => {
    const segment = dialog.locator(`[data-effort-level="${level.value}"]`)
    await expect(segment).toBeVisible()
    await expect(segment).toHaveText(level.label)
    return segment.evaluate((element) => {
      const range = document.createRange()
      range.selectNodeContents(element)
      const { x, y, width, height } = range.getBoundingClientRect()
      const { left, right } = element.getBoundingClientRect()
      const center = x + width / 2
      if (!width || center < left || center > right) {
        throw new Error('The segment label center must be inside its click target')
      }
      return { x: center, y: y + height / 2 }
    })
  }
  const clickLevel = async (level: Level) => {
    const point = await textPoint(level)
    await renderer.mouse.click(point.x, point.y)
    await assertSavedLevel(level)
  }
  const dragLevel = async (start: Level, end: Level) => {
    const before = await configuration()
    const from = await textPoint(start)
    const to = await textPoint(end)
    await renderer.mouse.move(from.x, from.y)
    await renderer.mouse.down()
    await renderer.mouse.move(to.x, to.y, { steps: 12 })
    await expect(slider).toHaveAttribute('aria-valuetext', end.label)
    assert.deepEqual(await configuration(), before, 'Dragging must only preview until release')
    await renderer.mouse.up()
    await assertSavedLevel(end)
  }
  const exerciseModelMenu = async (surface: 'chat' | 'code', final: Level) => {
    await openModels()
    await expect(dialog.getByRole('button', refresh)).toHaveCount(1)
    await searchBar.getByRole('button', refresh).click()
    const other = modelMenu.getByRole('button', { name: '其他 AI 提供商', exact: true })
    await other.click()
    await expect(other).toHaveAttribute('aria-pressed', 'true')
    await selectModel(fixtureModel)
    await selectModel(lane)
    await expect(fast).toBeEnabled()
    await closeMenu()
    await openModels()
    await expect(modelRow(lane)).toHaveAttribute('aria-current', 'true')
    await search.fill(fixtureModel.id)
    await selectModel(fixtureModel)
    await search.clear()
    await expect(fast).toHaveCount(0)
    await expect(dialog.locator('[data-effort-level]')).toHaveCount(levels.length)
    for (const level of levels) {
      await clickLevel(level)
    }
    const saved = await configuration()
    await clickLevel(levels[2])
    assert.deepEqual(await configuration(), saved, 'Re-selecting a segment must preserve state')
    await dragLevel(levels[2], levels[0])
    await dragLevel(levels[0], levels[2])
    if (final !== levels[2]) {
      await clickLevel(final)
    }
    await closeMenu()
    await openModels()
    await expect(modelRow(fixtureModel)).toHaveAttribute('aria-current', 'true')
    await assertSavedLevel(final)
    await expect(editor).toHaveText(ORIGINAL_DRAFT)
    await runtime.shot(`${surface}-model-menu`)
    await closeMenu()
    checks.push({
      surface,
      selected: [lane.id, fixtureModel.id],
      clickedText: levels.map((level) => level.label),
      reopened: await configuration()
    })
  }

  await openSources()
  await provider.click()
  await expect(dialog).toBeHidden()
  await exerciseModelMenu('chat', levels[2])
  const saved = await configuration()
  await renderer.getByRole('button', { name: 'Code 模式', exact: true }).click()
  const frame = renderer.frameLocator('[data-code-mode] iframe')
  await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60_000 })
  const decline = frame.getByRole('button', { name: /No, I don.t trust/ })
  if (await decline.count()) {
    await decline.click()
  }
  await expect(
    renderer.locator('[data-code-mode]').getByRole('button', { name: '刷新', exact: true })
  ).toBeEnabled({ timeout: 45_000 })
  record.codeIdentity = await identity.assertSame(true)
  assert.deepEqual(await configuration(), saved)
  await exerciseModelMenu('code', levels[0])
  await openSources()
  await runtime.shot('code-api-menu')
  await closeMenu()
  record.finalIdentity = await identity.assertSame(true)
  await expect(editor).toHaveText(ORIGINAL_DRAFT)
  assert.deepEqual(messageHistory(await runtime.history(sessionId)), history.originalHistory)
  record.finalConfiguration = await configuration()
  record.historyPreserved = true
  record.draftPreserved = true
  record.checks = checks
  record.apiRefreshSeparate = true
  record.noRealModelRequests = true
  await identity.dispose()
  assert.equal(
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    ),
    true
  )
  record.passed = true
} catch (error) {
  failure = error
  record.failure = String(error)
  if (page && !page.isClosed()) {
    try {
      record.shell = await page.locator('body').ariaSnapshot()
      await page.screenshot({ path: path.join(evidence, 'failure.png'), timeout: 5_000 })
    } catch (captureError) {
      record.captureError = String(captureError)
    }
  }
} finally {
  const cleanupErrors: string[] = []
  const noteCleanupError = (error: unknown) => cleanupErrors.push(String(error))
  if (app) {
    await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile }).catch(
      noteCleanupError
    )
  }
  record.cleanup = await tracker.cleanup(profile).catch(noteCleanupError)
  if (cleanupErrors.length) {
    record.cleanupErrors = cleanupErrors
    record.passed = false
    failure ??= new Error(cleanupErrors.join('\n'))
  }
  rmSync(temporary, { recursive: true, force: true })
  record.temporaryRemoved = !existsSync(temporary)
  writeFileSync(path.join(evidence, 'result.json'), `${JSON.stringify(record, null, 2)}\n`)
  clearInterval(keepAlive)
}
if (failure) {
  throw failure
}
console.log(JSON.stringify({ passed: record.passed, evidence }))
