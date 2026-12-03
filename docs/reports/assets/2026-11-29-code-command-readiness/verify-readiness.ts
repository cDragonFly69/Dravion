import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { createCodeThemeFixture } from '../2026-11-28-code-themes-conversations/code-theme-fixture'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes'
import { createPickerRuntime } from '../2026-11-28-model-picker-repair/picker-electron-runtime'
import { getOrcaElectronLaunchArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import {
  holdBridgeActivation,
  verifyCleanQuit
} from '../2026-11-29-code-exit-repair/code-exit-scenario'

async function verifyControls(page: Page, temporary: string, evidence: string, baseline: boolean) {
  const surface = page.locator('[data-code-mode]')
  const frame = page.frameLocator('iframe[title="Dravion Code 工作台"]')
  const sidebar = surface.getByRole('button', { name: '切换侧边栏', exact: true })
  const refresh = surface.getByRole('button', { name: '刷新', exact: true })
  const theme = surface.locator('[data-code-theme-controls]')
  await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60_000 })
  const decline = frame.getByRole('button', { name: /No, I don.t trust/ })
  if (await decline.count()) await decline.click()
  if (baseline) {
    await expect(sidebar).toBeEnabled()
    await sidebar.click()
    await expect(surface.getByRole('alert')).toContainText('The Code extension is not ready')
    await page.screenshot({ path: path.join(evidence, 'baseline-command-error.png') })
    return { reproduced: true }
  }
  await expect(sidebar).toBeDisabled()
  await expect(refresh).toBeDisabled()
  await expect(theme).toBeDisabled()
  const file = path.join(temporary, 'picker-fixture-project/README.md')
  writeFileSync(file, `${readFileSync(file, 'utf8')}\nEXTERNAL_CHANGE_WHILE_DISCONNECTED\n`)
  const latest = surface.getByRole('button', { name: /最近变更.*README.md/ })
  await expect(latest).toBeVisible()
  await expect(latest).toBeDisabled()
  await page.screenshot({ path: path.join(evidence, 'starting-controls-disabled.png') })
  await expect(surface.getByRole('button', { name: '重启 Code', exact: true })).toBeVisible({
    timeout: 40_000
  })
  await expect(sidebar).toBeDisabled()
  await expect(latest).toBeDisabled()
  await sidebar.evaluate((button: HTMLButtonElement) => button.click())
  await latest.evaluate((button: HTMLButtonElement) => button.click())
  await expect(surface.getByRole('alert')).toContainText('Code 工作台未连接')
  await expect(surface.getByRole('alert')).not.toContainText('Error invoking remote method')
  await page.screenshot({ path: path.join(evidence, 'disconnected-controls-disabled.png') })
  return { startupDisabled: true, disconnectedDisabled: true, latestChangeDisabled: true }
}

async function main() {
  const [build, destination, mode] = process.argv.slice(2)
  assert.ok(build && destination)
  const evidence = path.resolve(destination)
  assert.equal(existsSync(evidence), false)
  mkdirSync(evidence, { recursive: true })
  const temporary = mkdtempSync('/private/tmp/dravion-code-theme-')
  const tracker = createOwnedProcessTracker(temporary)
  const record: Record<string, unknown> = { viewport: { width: 1440, height: 960 }, passed: false }
  let app: ElectronApplication | undefined
  let page: Page | undefined
  let failure: unknown
  try {
    const fixture = createCodeThemeFixture(process.cwd(), path.resolve(build), temporary)
    assert.equal(
      fixture.packaged,
      false,
      'Fault injection requires a disposable development fixture.'
    )
    const marker = holdBridgeActivation(fixture.application, temporary)
    app = await _electron.launch({
      args: getOrcaElectronLaunchArgs(path.join(fixture.application, 'out/main/index.js'), false),
      env: {
        ...fixture.env,
        ORCA_BACKGROUND_LAUNCH: '1',
        ORCA_E2E_HEADLESS: '1',
        NODE_ENV: 'development'
      },
      timeout: 45_000
    })
    record.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
    assert.equal(record.hidden, true)
    page = await app.firstWindow()
    page.setDefaultTimeout(15_000)
    await page.setViewportSize({ width: 1440, height: 960 })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    await createPickerRuntime(page, temporary, evidence)
    await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
    record.controls = await verifyControls(page, temporary, evidence, mode === '--baseline')
    if (mode !== '--baseline') {
      const surface = page.locator('[data-code-mode]')
      const iframe = page.locator('iframe[title="Dravion Code 工作台"]')
      const originalUrl = await iframe.getAttribute('src')
      const restart = surface.getByRole('button', { name: '重启 Code', exact: true })
      await restart.click()
      await page.getByRole('dialog').getByRole('button', { name: '取消', exact: true }).click()
      assert.equal(await iframe.getAttribute('src'), originalUrl)
      writeFileSync(marker, 'Allow the synthetic activation failure to recover.\n')
      await restart.click()
      await page.getByRole('dialog').getByRole('button', { name: '重启 Code', exact: true }).click()
      const sidebar = surface.getByRole('button', { name: '切换侧边栏', exact: true })
      await expect(sidebar).toBeEnabled({ timeout: 60_000 })
      assert.notEqual(await iframe.getAttribute('src'), originalUrl)
      const frame = page.frameLocator('iframe[title="Dravion Code 工作台"]')
      const nativeSidebar = frame.locator('[id="workbench.parts.sidebar"]')
      await expect(surface.locator('[data-code-theme-controls]')).toBeEnabled()
      await expect(nativeSidebar).toBeVisible()
      await sidebar.click()
      await expect(nativeSidebar).toBeHidden()
      await sidebar.click()
      await expect(nativeSidebar).toBeVisible()
      await expect(surface.getByRole('alert')).toHaveCount(0)
      await page.screenshot({ path: path.join(evidence, 'recovered-sidebar-working.png') })
      await surface.getByRole('button', { name: /最近变更.*README.md/ }).click()
      const editor = frame
        .locator('[id="workbench.parts.editor"] .monaco-editor')
        .filter({ has: frame.locator('.view-lines') })
        .first()
      await expect(editor).toContainText('EXTERNAL_CHANGE_WHILE_DISCONNECTED')
      const child = page
        .frames()
        .find((candidate) => candidate.url().startsWith('http://127.0.0.1:'))!
      for (const target of [page, child]) {
        await (
          await page.context().newCDPSession(target)
        ).send('Emulation.setFocusEmulationEnabled', { enabled: true })
      }
      const input = editor.locator('textarea.inputarea, .native-edit-context').first()
      await input.focus()
      await page.keyboard.press('ControlOrMeta+End')
      await page.keyboard.insertText('\nUNSAVED_READINESS_CHECK\n')
      await expect(surface).toContainText('1 个未保存')
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close())
      await expect(page.locator('[data-sonner-toast]')).toContainText(/Code/)
      await expect(editor).toContainText('UNSAVED_READINESS_CHECK')
      await input.focus()
      await page.keyboard.press('ControlOrMeta+s')
      await expect(surface.getByText('1 个未保存', { exact: true })).toHaveCount(0)
      record.cleanQuit = await verifyCleanQuit(page, app)
      record.recoveredSidebarWorks = true
      record.latestChangeWorks = true
      record.cancelPreservedFrame = true
      record.unsavedCloseProtected = true
    }
    assert.deepEqual(errors, [])
    record.pageErrors = errors
    record.passed = true
  } catch (error) {
    failure = error
    record.error = String(error)
    if (page && !page.isClosed()) {
      record.shell = await page.locator('body').ariaSnapshot()
      await page.screenshot({ path: path.join(evidence, 'failure.png') })
    }
  } finally {
    if (app)
      await closeElectronAppForE2E(app, {
        cleanupDaemonsForUserDataDir: path.join(temporary, 'profile')
      })
    record.cleanup = await tracker.cleanup(path.join(temporary, 'profile'))
    rmSync(temporary, { recursive: true, force: true })
    record.temporaryRemoved = true
    writeFileSync(path.join(evidence, 'result.json'), JSON.stringify(record, null, 2))
  }
  if (failure) throw failure
  console.log(JSON.stringify({ passed: true, evidence }))
}

const keepAlive = setInterval(() => {}, 1_000)
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
