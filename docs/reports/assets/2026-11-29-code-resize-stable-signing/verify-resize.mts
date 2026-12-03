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

const [build, destination, mode] = process.argv.slice(2)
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
  await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
  const frame = page.frameLocator('[data-code-mode] iframe')
  await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60000 })
  const decline = frame.getByRole('button', { name: /No, I don.t trust/ })
  if (await decline.count()) {
    await decline.click()
  }
  await expect(
    page.locator('[data-code-mode]').getByRole('button', { name: '刷新', exact: true })
  ).toBeEnabled({ timeout: 45000 })
  const panel = page.locator('[data-code-native-slot]')
  await expect(panel).toBeVisible()
  await identity.assertSame(true)
  await page.screenshot({ path: path.join(evidence, 'initial.png') })
  const bounds = async () => {
    const b = await panel.boundingBox()
    assert.ok(b)
    return b
  }
  const drag = async (label: string, deltas: number[], steps = 12) => {
    const before = await bounds()
    const start = { x: before.x - 2, y: before.y + before.height / 2 }
    await page!.mouse.move(start.x, start.y)
    await page!.mouse.down()
    const observations = []
    for (const delta of deltas) {
      await page!.mouse.move(start.x + delta, start.y, { steps })
      observations.push({
        delta,
        bounds: await bounds(),
        active: await frame.locator('.monaco-sash.active').count(),
        inert: await panel.getAttribute('inert')
      })
    }
    await page!.mouse.up()
    const after = await bounds()
    record[label] = { before, observations, after }
    await page!.screenshot({ path: path.join(evidence, `${label}.png`) })
    return { before, after, observations }
  }
  // Widen the conversation first so its minimum width cannot mask rightward failure.
  const left = await drag('left', [-180])
  assert.ok(left.before.x - left.after.x > 140)
  const right = await drag('right', [120])
  if (mode === '--baseline') {
    record.reproduced = right.after.x - right.before.x < 30
    assert.equal(record.reproduced, true, 'Expected baseline to reproduce lost rightward input')
    // Clear the baseline's stuck sash within the iframe before teardown.
    await page.mouse.move(right.before.x - 60, right.before.y + 20)
    await page.mouse.down()
    await page.mouse.up()
  } else {
    assert.ok(right.after.x - right.before.x > 90, 'Rightward drag must shrink the conversation')
    const reverse = await drag('reverse', [-110, 70])
    assert.ok(reverse.before.x - reverse.observations[0].bounds.x > 80)
    assert.ok(reverse.after.x - reverse.before.x > 40, 'Must reverse direction without releasing')
    const fast = await drag('fast-right', [70], 1)
    assert.ok(fast.after.x - fast.before.x > 45, 'One rapid move must still reach the sash')
    const outside = await bounds()
    await page.mouse.move(outside.x - 2, outside.y + 100)
    await page.mouse.down()
    await page.mouse.move(outside.x - 62, outside.y + 100, { steps: 5 })
    await page.mouse.move(outside.x - 62, 20)
    await page.mouse.up()
    await expect(frame.locator('.monaco-sash.active')).toHaveCount(0)
    await expect.poll(() => panel.getAttribute('inert')).toBeNull()
    record.releasedOutsideFrame = true
    await identity.assertSame(true)
    await expect(runtime.editor(history.tab)).toHaveText(ORIGINAL_DRAFT)
    await runtime.editor(history.tab).click()
    await page.keyboard.insertText(' Resize verified.')
    await expect(runtime.editor(history.tab)).toContainText('Resize verified.')
    await runtime.pane(history.tab).getByRole('button', { name: /^模型/ }).click()
    await expect(
      page.getByRole('group', { name: 'API 供应商与订阅账号', exact: true })
    ).toBeVisible()
    await page.keyboard.press('Escape')
    record.identity = await identity.assertSame(true)
    record.interactiveAfterRelease = true
    await page.screenshot({ path: path.join(evidence, 'restored-input.png') })
  }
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
