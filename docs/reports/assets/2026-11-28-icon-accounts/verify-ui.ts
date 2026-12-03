import assert from 'node:assert/strict'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { getE2ECompletedOnboardingProfile } from '../../../../tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import {
  assertElectronResolvedIsolatedHome,
  createElectronHomeIsolation
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import {
  getElectronIsolatedKeychainArgs,
  getOrcaElectronLaunchArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = process.cwd()
const evidence = path.resolve(process.argv[3] ?? path.join(root, 'docs/reports/assets/2026-11-28-icon-accounts'))
const builtApp = path.resolve(process.argv[2] ?? '.dravion/icon-accounts')
const packaged = builtApp.endsWith('.app')
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')

async function main() {
  const temporary = mkdtempSync('/private/tmp/dravion-icon-accounts-')
  const userDataDir = path.join(temporary, 'profile')
  mkdirSync(userDataDir, { recursive: true })
  mkdirSync(evidence, { recursive: true })
  if (!packaged) {
    copyFileSync(path.join(root, 'package.json'), path.join(builtApp, 'package.json'))
    for (const directory of ['node_modules', 'resources', 'src', 'config', 'cloud', 'native']) {
      if (!existsSync(path.join(builtApp, directory))) {
        symlinkSync(path.join(root, directory), path.join(builtApp, directory))
      }
    }
  }
  const seed = getE2ECompletedOnboardingProfile()
  writeFileSync(
    path.join(userDataDir, 'orca-data.json'),
    JSON.stringify({
      ...seed,
      ui: { ...seed.ui, rightSidebarOpen: false },
      settings: { ...seed.settings, uiLanguage: 'zh', theme: 'dark', experimentalAppRail: true }
    })
  )
  const isolation = createElectronHomeIsolation({
    inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'zh_CN.UTF-8' },
    launchEnv: {},
    extraEnv: {},
    userDataDir
  })
  const record: Record<string, unknown> = {
    build: builtApp,
    viewport: { width: 1440, height: 900 },
    realModelCalls: 0,
    profile: 'isolated, completed onboarding, no user projects'
  }
  const errors: string[] = []
  let app, page, processHandle
  try {
    app = await _electron.launch({
      ...(packaged ? { executablePath: path.join(builtApp, 'Contents/MacOS/Dravion') } : {}),
      args: packaged
        ? [...getElectronIsolatedKeychainArgs(), '-ApplePersistenceIgnoreState', 'YES']
        : getOrcaElectronLaunchArgs(path.join(builtApp, 'out/main/index.js'), false),
      env: {
        ...isolation.env,
        ORCA_BACKGROUND_LAUNCH: '1',
        ORCA_E2E_HEADLESS: '1',
        NODE_ENV: 'development'
      },
      timeout: 45_000
    })
    processHandle = app.process()
    assertElectronResolvedIsolatedHome(
      await app.evaluate(({ app }) => app.getPath('home')),
      isolation
    )
    page = await app.firstWindow({ timeout: 30_000 })
    page.setDefaultTimeout(20_000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize(record.viewport)
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    await expect(page.getByText('开始工作', { exact: true })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    record.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((win) => !win.isVisible())
    )
    assert.equal(record.hidden, true)
    record.windowTitle = await page.title()
    record.packaged = await app.evaluate(({ app }) => app.isPackaged)
    record.version = await app.evaluate(({ app }) => app.getVersion())
    assert.equal(record.packaged, packaged)
    assert.match(String(record.windowTitle), /Dravion/)
    await expect(page.getByRole('button', { name: '打开 GitHub', exact: true })).toHaveCount(0)
    await page.mouse.move(1000, 100)
    await page.screenshot({ path: path.join(evidence, 'home-dark.png'), animations: 'disabled' })

    const inspectControls = async (name: string) => {
      const controls = await page.locator('.icon-control:visible').evaluateAll((buttons) =>
        buttons.map((button) => {
          const rect = button.getBoundingClientRect()
          return {
            label: button.getAttribute('aria-label') ?? button.textContent,
            width: rect.width,
            height: rect.height
          }
        })
      )
      assert.ok(controls.every((control) => control.width >= 32 && control.height >= 32))
      record[name] = controls
    }
    await inspectControls('homeIconTargets')
    const openAccounts = async () => {
      if (
        !(await page.getByRole('button', { name: 'AI 提供商账户 可选', exact: true }).isVisible())
      ) {
        await page.locator('[data-app-rail-item="account"]').click()
        await page.getByRole('menuitem', { name: /^设置/ }).click()
      }
      await page.getByRole('button', { name: 'AI 提供商账户 可选', exact: true }).click()
    }
    await openAccounts()
    await expect(page.getByRole('tab', { name: 'Claude', exact: true })).toBeVisible()
    await expect(page.getByRole('tabpanel')).toHaveCount(1)
    await page.screenshot({
      path: path.join(evidence, 'app-accounts-dark.png'),
      animations: 'disabled'
    })
    await page.getByRole('tab', { name: 'Codex', exact: true }).click()
    await expect(page.locator('#accounts-codex')).toBeVisible()
    await page.getByRole('button', { name: '收纳此提供商', exact: true }).click()
    await expect(page.getByRole('tab', { name: 'Codex', exact: true })).toHaveCount(0)
    await page.getByRole('button', { name: '其他提供商（9）', exact: true }).click()
    await page.screenshot({
      path: path.join(evidence, 'app-accounts-stored.png'),
      animations: 'disabled'
    })
    await page.getByRole('button', { name: '将 Codex 加入常用', exact: true }).click()
    await expect(page.getByRole('tab', { name: 'Codex', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    record.accountSwitchAndStoreRestore = true
    if (!packaged) {
      await page.evaluate(() =>
        window.__store
          .getState()
          .openSettingsTarget({ pane: 'accounts', repoId: null, sectionId: 'accounts-cursor' })
      )
      await expect(page.locator('#accounts-cursor')).toBeVisible()
      await expect(page.getByRole('tab', { name: 'Cursor', exact: true })).toHaveAttribute(
        'aria-selected',
        'true'
      )
      record.deepLinkToStoredProvider = true
    }
    await inspectControls('settingsIconTargets')
    await page.getByRole('tab', { name: 'Claude', exact: true }).click()
    await page.getByRole('button', { name: '收纳此提供商', exact: true }).click()
    await page.reload()
    await openAccounts()
    await expect(page.getByRole('tab', { name: 'Codex', exact: true })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Claude', exact: true })).toHaveCount(0)
    record.visibilitySurvivesReload = true
    await page.evaluate(() => window.api.settings.set({ theme: 'light' }))
    await page.reload()
    await openAccounts()
    await expect(page.getByRole('tab', { name: 'Codex', exact: true })).toBeVisible()
    await page.waitForFunction(() => !document.documentElement.classList.contains('dark'))
    await page.screenshot({
      path: path.join(evidence, 'app-accounts-light.png'),
      animations: 'disabled'
    })
    await page.setViewportSize({ width: 1000, height: 700 })
    await page.screenshot({
      path: path.join(evidence, 'app-accounts-compact.png'),
      animations: 'disabled'
    })
    record.compactViewport = { width: 1000, height: 700 }
    assert.deepEqual(errors, [])
    record.pageErrors = errors
    record.passed = true
  } catch (error) {
    record.failure = String(error)
    if (page) {
      record.dom = await page
        .locator('body')
        .innerText()
        .catch(() => '')
      await page.screenshot({ path: path.join(evidence, 'failure.png') }).catch(() => {})
    }
    throw error
  } finally {
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: userDataDir })
    }
    record.processExited =
      !processHandle || processHandle.exitCode !== null || processHandle.signalCode !== null
    rmSync(temporary, { recursive: true, force: true })
    record.profileRemoved = !existsSync(temporary)
    writeFileSync(
      path.join(evidence, packaged ? 'packaged-ui-result.json' : 'ui-result.json'),
      `${JSON.stringify(record, null, 2)}\n`
    )
  }
  assert.equal(record.processExited, true)
  console.log(JSON.stringify(record, null, 2))
}

const keepAlive = setInterval(() => {}, 1_000)
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
