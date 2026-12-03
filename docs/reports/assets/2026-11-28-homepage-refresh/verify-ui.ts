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
import { getOrcaElectronLaunchArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = process.cwd()
const evidence = path.resolve(process.argv[3] ?? path.join(root, 'docs/reports/assets/2026-11-28-homepage-refresh'))
const builtApp = path.resolve(process.argv[2] ?? '.dravion/landing-home')
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')

async function main() {
  const temporary = mkdtempSync('/private/tmp/dravion-homepage-')
  const userDataDir = path.join(temporary, 'profile')
  mkdirSync(userDataDir, { recursive: true })
  mkdirSync(evidence, { recursive: true })
  copyFileSync(path.join(root, 'package.json'), path.join(builtApp, 'package.json'))
  for (const directory of ['node_modules', 'resources', 'src', 'config', 'cloud', 'native']) {
    if (!existsSync(path.join(builtApp, directory))) {
      symlinkSync(path.join(root, directory), path.join(builtApp, directory))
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
      args: getOrcaElectronLaunchArgs(path.join(builtApp, 'out/main/index.js'), false),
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
    assert.match(String(record.windowTitle), /Dravion/)
    await expect(page.getByRole('button', { name: '打开 GitHub', exact: true })).toHaveCount(0)
    await page.mouse.move(1000, 100)
    await page.screenshot({ path: path.join(evidence, 'home-dark.png'), animations: 'disabled' })

    const start = page.getByRole('region', { name: '开始工作', exact: true })
    await start.getByRole('button', { name: '添加项目', exact: true }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    record.addProjectDialog = await page.getByRole('dialog').innerText()
    await page.screenshot({ path: path.join(evidence, 'add-project.png'), animations: 'disabled' })
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)

    const create = start.getByRole('button', { name: '创建工作区', exact: true })
    await create.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toBeVisible()
    record.createWorkspaceDialog = await page.getByRole('dialog').innerText()
    record.keyboardActivation = true
    await page.screenshot({
      path: path.join(evidence, 'create-workspace.png'),
      animations: 'disabled'
    })
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)

    await page.evaluate(() => window.api.settings.set({ theme: 'light' }))
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    await page.waitForFunction(() => !document.documentElement.classList.contains('dark'))
    await page.mouse.move(1000, 100)
    await page.screenshot({ path: path.join(evidence, 'home-light.png'), animations: 'disabled' })
    await page.setViewportSize({ width: 900, height: 640 })
    await expect(start.getByRole('button', { name: '添加项目', exact: true })).toBeInViewport()
    await expect(create).toBeInViewport()
    await page.screenshot({ path: path.join(evidence, 'home-compact.png'), animations: 'disabled' })
    record.compactViewport = { width: 900, height: 640 }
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
    writeFileSync(path.join(evidence, 'ui-result.json'), `${JSON.stringify(record, null, 2)}\n`)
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
