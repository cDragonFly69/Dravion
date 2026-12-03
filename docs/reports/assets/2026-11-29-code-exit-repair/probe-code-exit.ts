import assert from 'node:assert/strict'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { createCodeThemeFixture } from '../2026-11-28-code-themes-conversations/code-theme-fixture'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes'
import { createPickerRuntime } from '../2026-11-28-model-picker-repair/picker-electron-runtime'
import {
  getOrcaElectronLaunchArgs,
  getElectronIsolatedKeychainArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import { holdBridgeActivation, verifyExitRecovery, verifyCleanQuit } from './code-exit-scenario'

async function main() {
  const [build, destination, scenario] = process.argv.slice(2)
  assert.ok(build && destination)
  const evidence = path.resolve(destination)
  assert.equal(existsSync(evidence), false, 'Use a new evidence directory for each verification.')
  mkdirSync(evidence, { recursive: true })
  const temporary = mkdtempSync('/private/tmp/dravion-code-theme-')
  const tracker = createOwnedProcessTracker(temporary)
  const record: Record<string, unknown> = { viewport: { width: 1440, height: 960 }, passed: false }
  let app: ElectronApplication | undefined
  let page: Page | undefined
  let failure: unknown
  let processOutput = ''
  try {
    const fixture = createCodeThemeFixture(process.cwd(), path.resolve(build), temporary)
    const marker = scenario?.startsWith('--missing-bridge')
      ? holdBridgeActivation(fixture.application, temporary)
      : undefined
    app = await _electron.launch({
      ...(fixture.packaged
        ? { executablePath: path.resolve(build, 'Contents/MacOS/Dravion') }
        : {}),
      args: fixture.packaged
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
      timeout: 45_000
    })
    app.process().stdout?.on('data', (chunk) => {
      processOutput = `${processOutput}${chunk}`.slice(-25000)
    })
    app.process().stderr?.on('data', (chunk) => {
      processOutput = `${processOutput}${chunk}`.slice(-25000)
    })
    record.identity = await app.evaluate(({ app, BrowserWindow }) => ({
      home: app.getPath('home'),
      hidden: BrowserWindow.getAllWindows().every((w) => !w.isVisible())
    }))
    assert.equal((record.identity as { hidden: boolean }).hidden, true)
    page = await app.firstWindow()
    page.setDefaultTimeout(15_000)
    await page.setViewportSize({ width: 1440, height: 960 })
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    const runtime = await createPickerRuntime(page, temporary, evidence)
    if (scenario === '--home-root') {
      await runtime.rpc('repo.add', { path: fixture.isolation.isolatedHome, kind: 'folder' })
      await page.reload()
      await page.locator('[data-worktree-id]').filter({ hasText: 'home' }).first().click()
    }
    await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
    const frame = page.frameLocator('iframe[title="Dravion Code 工作台"]')
    await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60_000 })
    record.frameBefore = await frame.locator('body').ariaSnapshot()
    await page.screenshot({ path: path.join(evidence, 'initial.png') })
    const decline = frame.getByRole('button', { name: /No, I don.t trust/ })
    if (await decline.count()) await decline.click()
    if (marker) {
      record.recovery = await verifyExitRecovery(
        page,
        app,
        temporary,
        evidence,
        marker,
        scenario === '--missing-bridge-baseline'
      )
      record.passed = true
    } else {
      await expect(
        page.locator('[data-code-mode]').getByRole('button', { name: '刷新', exact: true })
      ).toBeEnabled({ timeout: 15_000 })
      record.ready = true
      if (scenario === '--restricted') {
        const child = page.frames().find((f) => f.url().startsWith('http://127.0.0.1:'))!
        await (
          await page.context().newCDPSession(child)
        ).send('Emulation.setFocusEmulationEnabled', { enabled: true })
        await frame.locator('.monaco-workbench').click({ position: { x: 350, y: 15 } })
        await page.keyboard.press('ControlOrMeta+Shift+P')
        const picker = frame.locator('.quick-input-widget')
        await expect(picker).toBeVisible()
        await picker.locator('input').fill('>Terminal: Create New Terminal')
        await picker
          .getByRole('option')
          .filter({ hasText: 'Terminal: Create New Terminal' })
          .first()
          .click()
        await expect(
          frame.getByRole('button', { name: 'Trust Folder & Continue', exact: true })
        ).toBeVisible()
        await frame.getByRole('button', { name: 'Cancel', exact: true }).click()
        await expect(frame.getByRole('button', { name: /^Restricted Mode:/ })).toBeVisible()
        record.restricted = true
        await expect(
          page.locator('[data-code-mode]').getByRole('button', { name: '刷新', exact: true })
        ).toBeEnabled({ timeout: 15_000 })
      }
      record.frameAfter = await frame.locator('body').ariaSnapshot()
      await page.screenshot({ path: path.join(evidence, 'ready.png') })
      record.cleanQuit = await verifyCleanQuit(page, app)
      record.passed = true
    }
  } catch (error) {
    failure = error
    record.failure = String(error)
    if (page && !page.isClosed()) {
      record.shell = await page.locator('body').ariaSnapshot()
      for (const frame of page.frames().filter((f) => f !== page!.mainFrame())) {
        const snapshot = await frame.locator('body').ariaSnapshot()
        if (snapshot) record.frameFailure = snapshot
      }
      await page.screenshot({ path: path.join(evidence, 'failure.png') })
    }
  } finally {
    const profiles = path.join(temporary, 'profile/profiles/local-default/code-workbench')
    const logs: Record<string, string> = {}
    try {
      for (const file of readdirSync(profiles, { recursive: true }).map(String)) {
        if (/remoteexthost\.log$|Dravion Workbench\.log$/.test(file))
          logs[file] = readFileSync(path.join(profiles, file), 'utf8')
      }
    } catch (error) {
      record.logCollectionError = String(error)
    }
    record.logs = logs
    record.exitBeforeCleanup = app
      ? {
          code: app.process().exitCode,
          signal: app.process().signalCode,
          windowClosed: page?.isClosed()
        }
      : null
    writeFileSync(path.join(evidence, 'process-output.txt'), processOutput)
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
  console.log(JSON.stringify({ passed: record.passed, evidence }))
}
const keepAlive = setInterval(() => {}, 1_000)
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
