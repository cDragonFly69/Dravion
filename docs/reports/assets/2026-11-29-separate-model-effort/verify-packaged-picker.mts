import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { createCodeThemeFixture } from '../2026-11-28-code-themes-conversations/code-theme-fixture.ts'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime.ts'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes.ts'
import { captureConversationIdentity } from '../2026-11-28-code-themes-conversations/code-theme-conversations.ts'
import {
  createPickerNativeHistory,
  ORIGINAL_DRAFT
} from '../2026-11-28-model-picker-repair/picker-electron-runtime.ts'
import {
  getOrcaElectronLaunchArgs,
  getElectronIsolatedKeychainArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args.ts'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown.ts'

const [build, destination] = process.argv.slice(2)
assert.ok(build && destination)
const evidence = path.resolve(destination)
assert.equal(existsSync(evidence), false)
mkdirSync(evidence, { recursive: true })
const temporary = mkdtempSync('/private/tmp/dravion-code-theme-')
const tracker = createOwnedProcessTracker(temporary)
const viewport = { width: 1440, height: 960 }
const record: Record<string, unknown> = { viewport, passed: false }
let app: ElectronApplication | undefined
let page: Page | undefined
let failure: unknown
let output = ''
const keepAlive = setInterval(() => {}, 1000)
try {
  // The legacy fixture prepares only synthetic state; the selected build runs unchanged.
  const fixture = createCodeThemeFixture(process.cwd(), process.cwd(), temporary)
  const packaged = build.endsWith('.app')
  app = await _electron.launch({
    ...(packaged ? { executablePath: path.resolve(build, 'Contents/MacOS/Tavro') } : {}),
    args: packaged
      ? [
          ...getElectronIsolatedKeychainArgs(),
          '-ApplePersistenceIgnoreState',
          'YES',
          `--user-data-dir=${fixture.profile}`
        ]
      : getOrcaElectronLaunchArgs(path.join(fixture.application, 'out/main/index.js'), false),
    env: {
      ...fixture.env,
      ORCA_BACKGROUND_LAUNCH: '1',
      ORCA_E2E_HEADLESS: '1',
      NODE_ENV: 'development'
    },
    timeout: 45000
  })
  for (const stream of [app.process().stdout, app.process().stderr]) {
    stream?.on('data', (chunk) => {
      output = `${output}${chunk}`.slice(-25000)
    })
  }
  const launch = await app.evaluate(({ app, BrowserWindow }) => ({
    home: app.getPath('home'),
    hidden: BrowserWindow.getAllWindows().every((w) => !w.isVisible())
  }))
  record.launch = launch
  assert.equal(launch.hidden, true)
  page = await app.firstWindow()
  page.setDefaultTimeout(15000)
  await page.setViewportSize(viewport)
  const runtime = await createCodeThemeRuntime(page, temporary, evidence)
  const history = await createPickerNativeHistory(runtime)
  const identity = await captureConversationIdentity(runtime, history.tab)
  const editor = runtime.editor(history.tab)
  const options = () => runtime.rpc<{ current: Record<string, unknown> }>('agentSession.options', { sessionId: history.sessionId })
  const openModels = async () => {
    await runtime.pane(history.tab).getByRole('button', { name: /^模型/ }).click()
    await expect(page!.locator('[data-slot="model-picker"]')).toBeVisible()
  }
  const closeMenu = async () => {
    await page!.keyboard.press('Escape')
    await page!.getByRole('dialog').waitFor({ state: 'hidden' })
  }
  await runtime.pane(history.tab).getByRole('button', { name: /^API/ }).click()
  await page.getByRole('button', { name: 'Fixture Codex API 01', exact: true }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await openModels()
  await page.getByRole('option', { name: /定制 Codex/ }).first().click()
  await expect(page.getByRole('slider')).toBeVisible()
  await page.getByRole('slider').press('End')
  await expect.poll(async () => (await runtime.selection(history.sessionId)).route?.effort).toBe('high')
  const selected = await runtime.selection(history.sessionId)
  assert.equal(selected.route?.model, 'fixture-model')
  await expect(editor).toHaveText(ORIGINAL_DRAFT)
  await expect(page.getByRole('toolbar').getByRole('button', { name: '快速', exact: true })).toBeDisabled()
  await page.screenshot({ path: path.join(evidence, 'chat-model-menu.png'), animations: 'disabled' })
  await closeMenu()
  const savedOptions = (await options()).current
  record.saved = { selection: selected, options: savedOptions }
  await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
  const frame = page.frameLocator('[data-code-mode] iframe')
  await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60000 })
  const decline = frame.getByRole('button', { name: /No, I don.t trust/ })
  if (await decline.count()) await decline.click()
  await expect(page.locator('[data-code-mode]').getByRole('button', { name: '刷新', exact: true })).toBeEnabled({ timeout: 45000 })
  record.codeIdentity = await identity.assertSame(true)
  await openModels()
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuetext', 'High')
  assert.deepEqual((await options()).current, savedOptions)
  await page.getByRole('slider').press('Home')
  await expect.poll(async () => (await runtime.selection(history.sessionId)).route?.effort ?? null).toBeNull()
  await expect(editor).toHaveText(ORIGINAL_DRAFT)
  await page.screenshot({ path: path.join(evidence, 'code-model-menu.png'), animations: 'disabled' })
  await runtime.pane(history.tab).getByRole('button', { name: /^API/ }).click()
  await expect(page.getByRole('button', { name: 'Fixture Codex API 01', exact: true })).toBeVisible()
  await page.screenshot({ path: path.join(evidence, 'code-api-menu.png'), animations: 'disabled' })
  await closeMenu()
  record.finalSelection = await runtime.selection(history.sessionId)
  record.finalIdentity = await identity.assertSame(true)
  await expect(editor).toHaveText(ORIGINAL_DRAFT)
  const finalHistory = (await runtime.history(history.sessionId)).items.filter((item) => item.body.kind === 'message').map((item) => ({ itemId: item.itemId, body: item.body }))
  assert.deepEqual(finalHistory, history.originalHistory)
  record.historyPreserved = true
  record.draftPreserved = true
  record.noRealModelRequests = true
  await identity.dispose()
  record.passed = true
} catch (error) {
  failure = error
  record.failure = String(error)
  if (page && !page.isClosed()) {
    record.shell = await page.locator('body').ariaSnapshot()
    await page.screenshot({ path: path.join(evidence, 'failure.png') })
  }
} finally {
  if (app) {
    await closeElectronAppForE2E(app, {
      cleanupDaemonsForUserDataDir: path.join(temporary, 'profile')
    })
  }
  record.cleanup = await tracker.cleanup(path.join(temporary, 'profile'))
  rmSync(temporary, { recursive: true, force: true })
  record.temporaryRemoved = true
  writeFileSync(path.join(evidence, 'result.json'), `${JSON.stringify(record, null, 2)}\n`)
  writeFileSync(path.join(evidence, 'process-output.txt'), output)
  clearInterval(keepAlive)
}
if (failure) {
  throw failure
}
console.log(JSON.stringify({ passed: record.passed, reproduced: record.reproduced, evidence }))
