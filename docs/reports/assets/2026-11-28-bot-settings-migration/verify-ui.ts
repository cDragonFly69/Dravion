import { verifyWorkingHours, verifyNarrowWorkingHours } from './verify-working-hours'
import assert from 'node:assert/strict'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { seedBotSettingsProfile } from './settings-ui-profile'
import { assertElectronResolvedIsolatedHome } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import {
  getElectronIsolatedKeychainArgs,
  getOrcaElectronLaunchArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = process.cwd()
const evidence = path.resolve(
  process.argv[3] ?? path.join(root, 'docs/reports/assets/2026-11-28-bot-settings-migration')
)
const builtApp = path.resolve(process.argv[2] ?? '.')
const packaged = builtApp.endsWith('.app')
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')

async function main() {
  mkdirSync(evidence, { recursive: true })
  const temporary = mkdtempSync('/private/tmp/dravion-bots-ui-')
  const profile = path.join(temporary, 'profile')
  mkdirSync(profile)
  if (!packaged && builtApp !== root) {
    copyFileSync(path.join(root, 'package.json'), path.join(builtApp, 'package.json'))
    for (const directory of ['node_modules', 'resources', 'src', 'config', 'cloud', 'native']) {
      if (!existsSync(path.join(builtApp, directory))) {
        symlinkSync(path.join(root, directory), path.join(builtApp, directory))
      }
    }
  }
  const { isolation, databasePath, originalDatabase } = seedBotSettingsProfile(profile)
  const record: Record<string, unknown> = {
    build: builtApp,
    packaged,
    viewport: { width: 1440, height: 900 },
    realModelMessages: 0,
    fixtureSources: { claude: 18, codex: 14 },
    checks: []
  }
  const checks = record.checks as string[]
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
      timeout: 45000
    })
    processHandle = app.process()
    assertElectronResolvedIsolatedHome(
      await app.evaluate(({ app }) => app.getPath('home')),
      isolation
    )
    page = await app.firstWindow({ timeout: 30000 })
    page.setDefaultTimeout(10000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize(record.viewport)
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    record.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((win) => !win.isVisible())
    )
    assert.equal(record.hidden, true)
    record.version = await app.evaluate(({ app }) => app.getVersion())
    assert.equal(await app.evaluate(({ app }) => app.isPackaged), packaged)

    const rpc = async (method: string, params?: unknown) => {
      const response = await page.evaluate(
        ({ method, params }) => window.api.runtime.call({ method, ...(params ? { params } : {}) }),
        { method, params }
      )
      assert.equal(response.ok, true, JSON.stringify(response.error))
      return response.result
    }
    const botName = 'Fixture Employee'
    const created = await rpc('bots.create', {
      name: botName,
      agent: 'codex',
      takingOver: true,
      workHours: {
        timeZone: 'UTC',
        windows: [
          { weekdays: [((new Date().getUTCDay() + 1) % 7) + 1], startMinute: 0, endMinute: 1 }
        ]
      }
    })
    const botId = created.bot.id
    await rpc('bots.update', {
      botId,
      updates: { lookAround: { on: false }, tidyUp: { on: false } }
    })
    const readBot = async () => (await rpc('bots.list')).bots.find((bot) => bot.id === botId)
    const openBotSettings = async () => {
      await page.locator('[data-app-rail-item="account"]').click()
      await page.getByRole('menuitem', { name: /^设置/ }).click()
      await page.getByRole('button', { name: 'Bots', exact: true }).click()
      await page
        .getByRole('button', { name: new RegExp(`^${botName}`) })
        .last()
        .click()
      await expect(page.locator('[data-bot-settings-root]')).toBeVisible()
    }
    await page.reload()
    await openBotSettings()
    await expect(page.getByRole('tab', { name: '详情', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await expect(page.locator('[data-bot-work-status]')).toContainText('非工作时间')
    const initialStatus = await rpc('bots.work.status', { botId })
    assert.equal(initialStatus.workingHours.available, false)
    assert.equal(initialStatus.workingHours.timeZone, 'UTC')
    checks.push('Work status comes from the runtime host and respects the saved work schedule')
    const choose = async (source: string) => {
      await page.getByRole('button', { name: /API 提供商与模型/ }).click()
      const dialog = page.getByRole('dialog')
      await expect(dialog.getByRole('group', { name: 'API 供应商', exact: true })).toBeVisible()
      await dialog.getByRole('button', { name: source, exact: true }).click()
      const option = dialog.locator('[role="option"][data-value="fixture-model"]')
      await expect(option).toHaveAttribute('aria-disabled', 'false')
      await option.click()
      await expect(dialog).toHaveCount(0)
      const bot = await readBot()
      const providers = await page.evaluate(() => window.api.ccSwitch.list('codex'))
      assert.equal(
        providers.find((entry) => entry.id === bot.launch.ccSwitch.providerId)?.name,
        source
      )
      assert.equal(bot.launch.model, 'fixture-model')
      return bot.launch.ccSwitch
    }
    const route = await choose('Fixture API 01')
    await page.getByRole('combobox', { name: '思考等级', exact: true }).click()
    await page.getByRole('option', { name: 'high', exact: true }).click()
    await expect.poll(async () => (await readBot()).launch.ccSwitch.effort).toBe('high')
    const first = await rpc('bots.session.start', { botId })
    const firstBinding = await page.evaluate(
      (id) => window.api.ccSwitch.selection(id),
      first.sessionId
    )
    assert.deepEqual(firstBinding.route, { ...route, effort: 'high' })
    checks.push(
      'Bot provider, model and effort persist; first empty session carries the saved route'
    )
    await page.screenshot({
      path: path.join(evidence, 'bot-model-dark.png'),
      animations: 'disabled'
    })
    await choose('Fixture API 02')
    const second = await rpc('bots.session.start', { botId })
    assert.notEqual(first.sessionId, second.sessionId)
    const secondBinding = await page.evaluate(
      (id) => window.api.ccSwitch.selection(id),
      second.sessionId
    )
    assert.equal(secondBinding.route.providerId, (await readBot()).launch.ccSwitch.providerId)
    checks.push('Changing the provider creates a matching new empty conversation')
    await page.getByRole('button', { name: '暂停工作', exact: true }).click()
    await expect.poll(async () => (await readBot()).paused).toBe(true)
    await expect(page.locator('[data-bot-work-status]')).toContainText('已暂停')
    assert.equal((await rpc('bots.work.status', { botId })).paused, true)
    await page.getByRole('button', { name: '恢复工作', exact: true }).click()
    await expect.poll(async () => (await readBot()).paused).toBe(false)
    checks.push('Pause and resume use the existing Bot update and persist on the host')
    await page.getByRole('button', { name: '值班与倡议', exact: true }).click()
    await expect(page.getByRole('switch', { name: '巡视', exact: true })).toBeVisible()
    await page.getByRole('switch', { name: '巡视', exact: true }).click()
    await expect.poll(async () => (await readBot()).lookAround.on).toBe(true)
    await page.getByRole('switch', { name: '巡视', exact: true }).click()
    await expect.poll(async () => (await readBot()).lookAround.on).toBe(false)
    await page.screenshot({
      path: path.join(evidence, 'bot-duty-dark.png'),
      animations: 'disabled'
    })
    await page.getByRole('button', { name: '返回设置', exact: true }).click()
    await expect(page.getByRole('button', { name: '值班与倡议', exact: true })).toBeFocused()
    assert.equal((await readBot()).permissionMode, created.bot.permissionMode)
    checks.push('Duty reuses look-around settings and leaves execution permission unchanged')
    await page.getByRole('tab', { name: '资料库', exact: true }).click()
    await expect(page.getByRole('button', { name: '打开 Bot 文件', exact: true })).toBeEnabled()
    await page.locator('[data-settings-page="soul"]').click()
    await page.getByRole('button', { name: '返回设置', exact: true }).click()
    await expect(page.getByRole('tab', { name: '资料库', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await expect(page.locator('[data-settings-page="soul"]')).toBeFocused()
    await page.screenshot({
      path: path.join(evidence, 'bot-library-dark.png'),
      animations: 'disabled'
    })
    await page.getByRole('tab', { name: '电脑', exact: true }).click()
    await expect(page.getByRole('button', { name: '复制路径', exact: true })).toBeVisible()
    await page.screenshot({
      path: path.join(evidence, 'bot-computer-dark.png'),
      animations: 'disabled'
    })
    await page.getByRole('tab', { name: '详情', exact: true }).click()
    checks.push(
      'Details, Library and Computer tabs navigate; Back restores Library and its trigger focus'
    )
    const { saved, dialog } = await verifyWorkingHours(page, readBot, checks)
    await page.evaluate(() => window.api.settings.set({ theme: 'light' }))
    await page.reload()
    await openBotSettings()
    assert.deepEqual((await readBot()).workHours, saved)
    assert.deepEqual((await readBot()).launch.ccSwitch, secondBinding.route)
    checks.push('Provider, model and working hours survive renderer reload')
    await page.getByRole('button', { name: '设置时间', exact: true }).click()
    record.narrowLayout = await verifyNarrowWorkingHours(page, evidence, checks)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.screenshot({
      path: path.join(evidence, 'bot-hours-light.png'),
      animations: 'disabled'
    })
    await dialog.getByRole('button', { name: '取消', exact: true }).click()
    await page.getByRole('button', { name: /API 提供商与模型/ }).click()
    await page.screenshot({
      path: path.join(evidence, 'bot-provider-light.png'),
      animations: 'disabled'
    })
    await page.getByRole('dialog').press('Escape')
    await page.getByRole('tab', { name: '资料库', exact: true }).click()
    await page.getByRole('button', { name: '打开 Bot 文件', exact: true }).click()
    await expect(page.locator('[data-bot-settings-root]')).toHaveCount(0)
    await expect(page.getByText('SOUL.md', { exact: true }).first()).toBeVisible()
    checks.push('Library opens the Bot workspace in the existing file explorer')
    assert.deepEqual(readFileSync(databasePath), originalDatabase)
    checks.push('CC Switch fixture database remains byte-identical')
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
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile })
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
const keepAlive = setInterval(() => {}, 1000)
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
