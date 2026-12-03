import { runLiveChat } from './verify-live-chat'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import path from 'node:path'
import { getE2ECompletedOnboardingProfile } from '../../../../tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import {
  assertElectronResolvedIsolatedHome,
  createElectronHomeIsolation
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { getOrcaElectronLaunchArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = process.cwd()
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-workbuddy-doubao-integration')
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')
const live = process.argv.includes('--live')
const appIndex = process.argv.indexOf('--app')
const packagedApp = appIndex !== -1 ? process.argv[appIndex + 1] : undefined
assert.ok(
  appIndex === -1 || (packagedApp && path.isAbsolute(packagedApp)),
  '--app needs an absolute app path'
)
const screenshotPrefix = packagedApp ? 'packaged-' : ''

async function main() {
  const temporary = mkdtempSync('/private/tmp/dravion-client-agents-ui-')
  const profile = path.join(temporary, 'profile')
  mkdirSync(profile)
  const seed = getE2ECompletedOnboardingProfile()
  writeFileSync(
    path.join(profile, 'orca-data.json'),
    JSON.stringify({
      ...seed,
      ui: { ...seed.ui, rightSidebarOpen: false },
      settings: {
        ...seed.settings,
        theme: 'dark',
        uiLanguage: 'zh',
        experimentalAppRail: true,
        agentDefaultEnv: {
          workbuddy: {
            HOME: homedir(),
            WORKBUDDY_CONFIG_DIR: path.join(temporary, 'workbuddy'),
            CODEBUDDY_DISABLE_TRACE_COLLECTOR: '1',
            CODEBUDDY_DISABLE_FILE_LOGS: '1'
          }
        }
      }
    })
  )
  const isolation = createElectronHomeIsolation({
    inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'zh_CN.UTF-8' },
    launchEnv: {},
    extraEnv: {},
    userDataDir: profile
  })
  const record: Record<string, unknown> = {
    viewport: { width: 1440, height: 900 },
    checks: [],
    realMessages: 0
  }
  const checks = record.checks as string[]
  const errors: string[] = []
  let app, page, handle
  try {
    app = await _electron.launch({
      ...(packagedApp ? { executablePath: path.join(packagedApp, 'Contents/MacOS/Dravion') } : {}),
      args: packagedApp
        ? ['--password-store=basic', '--use-mock-keychain', '-ApplePersistenceIgnoreState', 'YES']
        : getOrcaElectronLaunchArgs(path.join(root, 'out/main/index.js'), false),
      env: {
        ...isolation.env,
        ORCA_BACKGROUND_LAUNCH: '1',
        ORCA_E2E_HEADLESS: '1',
        NODE_ENV: packagedApp ? 'production' : 'development'
      },
      timeout: 45000
    })
    handle = app.process()
    record.identity = await app.evaluate(({ app }) => ({
      name: app.getName(),
      version: app.getVersion(),
      packaged: app.isPackaged
    }))
    assert.equal((record.identity as { packaged: boolean }).packaged, Boolean(packagedApp))
    assertElectronResolvedIsolatedHome(
      await app.evaluate(({ app }) => app.getPath('home')),
      isolation
    )
    page = await app.firstWindow({ timeout: 30000 })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize(record.viewport)
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    record.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((win) => !win.isVisible())
    )
    assert.equal(record.hidden, true)
    const rpc = async (method: string, params?: unknown) => {
      const response = await page.evaluate(
        ({ method, params }) => window.api.runtime.call({ method, ...(params ? { params } : {}) }),
        { method, params }
      )
      assert.equal(response.ok, true, JSON.stringify(response.error))
      return response.result
    }
    const botName = '客户端连接验收'
    const { bot } = await rpc('bots.create', {
      name: botName,
      agent: 'workbuddy',
      takingOver: true
    })
    await rpc('bots.update', {
      botId: bot.id,
      updates: { lookAround: { on: false }, tidyUp: { on: false } }
    })
    const readBot = async () => (await rpc('bots.list')).bots.find((item) => item.id === bot.id)
    const runLive = (sessionId: string, agent: string) =>
      runLiveChat(page, rpc, evidence, record, sessionId, agent)
    const openSettings = async () => {
      await page.locator('[data-app-rail-item="account"]').click()
      await page.getByRole('menuitem', { name: /^设置/ }).click()
      await page.getByRole('button', { name: 'Bots', exact: true }).click()
      await page.getByRole('button', { name: botName, exact: false }).last().click()
      await expect(page.locator('[data-bot-settings-root]')).toBeVisible()
      await page.locator('button[data-settings-page="agent"]').click()
    }
    await page.reload()
    await openSettings()
    await page.locator('[data-agent-launch-picker-trigger]').click()
    const menu = page.locator('[data-agent-launch-picker]')
    await expect(menu).toBeVisible()
    const workbuddy = menu.getByRole('tab', { name: 'WorkBuddy', exact: true })
    const doubao = menu.getByRole('tab', { name: '豆包', exact: true })
    await expect(workbuddy).toBeVisible()
    await expect(doubao).toBeVisible()
    checks.push('WorkBuddy and Doubao both appear in the native Bot Agent picker')
    record.workbuddyCatalog = await rpc('agentSession.modelCatalog', {
      agent: 'workbuddy',
      waitForListing: true
    })
    await page.screenshot({
      path: path.join(evidence, `${screenshotPrefix}agent-picker-dark.png`),
      animations: 'disabled'
    })
    await doubao.click()
    const confirm = page.getByRole('dialog', { name: /^将 客户端连接验收 切换到/ })
    await expect(confirm).toBeVisible()
    await confirm.getByRole('button', { name: /豆包/ }).click()
    await expect.poll(async () => (await readBot()).agent).toBe('doubao')
    const first = await rpc('bots.session.start', { botId: bot.id })
    record.doubaoSessionCreated = Boolean(first.sessionId)
    checks.push('Selecting Doubao saves the Agent and creates a native chat session')
    await page.reload()
    assert.equal((await readBot()).agent, 'doubao')
    await openSettings()
    await page.screenshot({
      path: path.join(evidence, `${screenshotPrefix}doubao-bot-dark.png`),
      animations: 'disabled'
    })
    if (live) {
      await runLive(first.sessionId, 'doubao')
      await openSettings()
    }
    await page.locator('[data-agent-launch-picker-trigger]').click()
    await menu.getByRole('tab', { name: 'WorkBuddy', exact: true }).click()
    await expect(confirm).toBeVisible()
    await confirm.getByRole('button', { name: /WorkBuddy/ }).click()
    await expect.poll(async () => (await readBot()).agent).toBe('workbuddy')
    const second = await rpc('bots.session.start', { botId: bot.id })
    assert.notEqual(second.sessionId, first.sessionId)
    if (live) {
      await runLive(second.sessionId, 'workbuddy')
    }
    await page.evaluate(() => window.api.settings.set({ theme: 'light' }))
    await page.reload()
    await openSettings()
    await page.screenshot({
      path: path.join(evidence, `${screenshotPrefix}workbuddy-bot-light.png`),
      animations: 'disabled'
    })
    record.hiddenAfter = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((win) => !win.isVisible())
    )
    assert.equal(record.hiddenAfter, true)
    assert.deepEqual(errors, [])
    record.passed = true
  } catch (error) {
    record.failure = String(error)
    if (page) {
      record.dom = await page
        .locator('body')
        .innerText()
        .catch(() => '')
      record.dom = String(record.dom).replace(/「[^」]*」/g, '「已确认的测试对话」')
    }
    throw error
  } finally {
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile })
    }
    record.processExited = !handle || handle.exitCode !== null || handle.signalCode !== null
    if (live && !record.passed) {
      writeFileSync(
        path.join(root, '.dravion/workbuddy-doubao/retained-ui-profile.json'),
        JSON.stringify({ temporary, profile })
      )
    } else {
      rmSync(temporary, { recursive: true, force: true })
    }
    record.profileRemoved = !existsSync(temporary)
    record.pageErrors = errors
    writeFileSync(
      path.join(evidence, live ? 'ui-live-result.json' : `${screenshotPrefix}ui-result.json`),
      `${JSON.stringify(record, null, 2)}\n`
    )
  }
  assert.equal(record.processExited, true)
  console.log(JSON.stringify(record, null, 2))
}
const keepAlive = setInterval(() => {}, 1000)
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
