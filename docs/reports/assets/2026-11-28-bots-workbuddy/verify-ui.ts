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
import { DatabaseSync } from 'node:sqlite'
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
const evidence = path.resolve(
  process.argv[3] ?? path.join(root, 'docs/reports/assets/2026-11-28-bots-workbuddy')
)
const builtApp = path.resolve(process.argv[2] ?? '.dravion/bots-workbuddy')
const packaged = builtApp.endsWith('.app')
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')

async function main() {
  mkdirSync(evidence, { recursive: true })
  const temporary = mkdtempSync('/private/tmp/dravion-bots-ui-')
  const profile = path.join(temporary, 'profile')
  mkdirSync(profile)
  if (!packaged) {
    copyFileSync(path.join(root, 'package.json'), path.join(builtApp, 'package.json'))
    for (const directory of ['node_modules', 'resources', 'src', 'config', 'cloud', 'native']) {
      if (!existsSync(path.join(builtApp, directory)))
        symlinkSync(path.join(root, directory), path.join(builtApp, directory))
    }
  }
  const seed = getE2ECompletedOnboardingProfile()
  writeFileSync(
    path.join(profile, 'orca-data.json'),
    JSON.stringify({
      ...seed,
      ui: { ...seed.ui, rightSidebarOpen: false },
      settings: { ...seed.settings, theme: 'dark', uiLanguage: 'zh', experimentalAppRail: true }
    })
  )
  const isolation = createElectronHomeIsolation({
    inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'zh_CN.UTF-8' },
    launchEnv: {},
    extraEnv: {},
    userDataDir: profile
  })
  mkdirSync(path.join(isolation.isolatedHome, '.cc-switch'))
  const databasePath = path.join(isolation.isolatedHome, '.cc-switch/cc-switch.db')
  const database = new DatabaseSync(databasePath)
  database.exec(
    'CREATE TABLE providers (id TEXT, app_type TEXT, name TEXT, is_current INTEGER, sort_index INTEGER, created_at INTEGER, settings_config TEXT, category TEXT)'
  )
  for (const agent of ['claude', 'codex']) {
    const count = agent === 'claude' ? 18 : 14
    const officialName = agent === 'claude' ? 'Claude Official' : 'OpenAI Official'
    database
      .prepare('INSERT INTO providers VALUES (?,?,?,?,?,?,?,?)')
      .run(
        'official',
        agent,
        officialName,
        0,
        0,
        1,
        JSON.stringify(agent === 'claude' ? { env: {} } : { auth: {}, config: '' }),
        'official'
      )
    for (let index = 1; index < count; index++) {
      const settings =
        agent === 'claude'
          ? {
              env: {
                ANTHROPIC_AUTH_TOKEN: 'fixture-only-not-a-real-key',
                ANTHROPIC_BASE_URL: 'https://fixture.invalid',
                ANTHROPIC_DEFAULT_FABLE_MODEL: 'fixture-fable',
                ANTHROPIC_DEFAULT_FABLE_MODEL_NAME: '定制 Fable'
              }
            }
          : {
              auth: { OPENAI_API_KEY: 'fixture-only-not-a-real-key' },
              config:
                'model="fixture-model"\nmodel_provider="fixture"\n[model_providers.fixture]\nbase_url="https://fixture.invalid/v1"\nwire_api="responses"',
              modelCatalog: {
                models: [
                  {
                    id: 'fixture-model',
                    displayName: '定制 Codex',
                    reasoningLevels: ['low', 'high']
                  }
                ]
              }
            }
      database
        .prepare('INSERT INTO providers VALUES (?,?,?,?,?,?,?,?)')
        .run(
          `api-${index}`,
          agent,
          index === count - 1 ? '配置待补全' : `Fixture API ${String(index).padStart(2, '0')}`,
          index === 1 ? 1 : 0,
          index,
          index + 1,
          JSON.stringify(index === count - 1 ? { env: {} } : settings),
          null
        )
    }
  }
  database.close()
  const originalDatabase = readFileSync(databasePath)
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
      workHours: { timeZone: 'UTC', windows: [
        { weekdays: [(new Date().getUTCDay() + 1) % 7 + 1], startMinute: 0, endMinute: 1 }
      ] }
    })
    const botId = created.bot.id
    await rpc('bots.update', { botId, updates: { lookAround: { on: false }, tidyUp: { on: false } } })
    const readBot = async () => (await rpc('bots.list')).bots.find((bot) => bot.id === botId)
    const openBotSettings = async () => {
      await page.locator('[data-app-rail-item="account"]').click()
      await page.getByRole('menuitem', { name: /^设置/ }).click()
      await page.getByRole('button', { name: 'Bots', exact: true }).click()
      await page.getByRole('button', { name: new RegExp('^' + botName) }).last().click()
      await expect(page.locator('[data-bot-settings-root]')).toBeVisible()
    }
    await page.reload()
    await openBotSettings()
    await page.locator('button[data-settings-page="agent"]').click()
    const choose = async (source: string) => {
      await page.getByRole('button', { name: /API 提供商与模型/ }).click()
      const dialog = page.getByRole('dialog')
      await expect(dialog.getByRole('group', { name: 'API 供应商', exact: true })).toBeVisible()
      await dialog.getByRole('button', { name: source, exact: true }).click()
      await dialog.locator('[role="option"][data-value="fixture-model"]').click()
      await expect(dialog).toHaveCount(0)
      const bot = await readBot()
      const providers = await page.evaluate(() => window.api.ccSwitch.list('codex'))
      assert.equal(providers.find((entry) => entry.id === bot.launch.ccSwitch.providerId)?.name, source)
      assert.equal(bot.launch.model, 'fixture-model')
      return bot.launch.ccSwitch
    }
    const route = await choose('Fixture API 01')
    await page.getByRole('combobox', { name: '推理等级', exact: true }).click()
    await page.getByRole('option', { name: 'high', exact: true }).click()
    await expect.poll(async () => (await readBot()).launch.ccSwitch.effort).toBe('high')
    const first = await rpc('bots.session.start', { botId })
    const firstBinding = await page.evaluate((id) => window.api.ccSwitch.selection(id), first.sessionId)
    assert.deepEqual(firstBinding.route, { ...route, effort: 'high' })
    checks.push('Bot provider, model and effort persist; first empty session carries the saved route')
    await page.screenshot({ path: path.join(evidence, 'bot-model-dark.png'), animations: 'disabled' })
    await choose('Fixture API 02')
    const second = await rpc('bots.session.start', { botId })
    assert.notEqual(first.sessionId, second.sessionId)
    const secondBinding = await page.evaluate((id) => window.api.ccSwitch.selection(id), second.sessionId)
    assert.equal(secondBinding.route.providerId, (await readBot()).launch.ccSwitch.providerId)
    checks.push('Changing the provider creates a matching new empty conversation')
    await page.getByRole('button', { name: '返回设置', exact: true }).click()
    await page.getByRole('button', { name: /^工作时间/ }).click()
    const dialog = page.getByRole('dialog', { name: '工作时间', exact: true })
    await dialog.getByLabel('时区', { exact: true }).fill('Asia/Shanghai')
    await dialog.getByLabel('开始时间', { exact: true }).first().fill('09:00')
    await dialog.getByLabel('结束时间', { exact: true }).first().fill('18:00')
    await dialog.getByRole('button', { name: '添加时段', exact: true }).click()
    await dialog.getByLabel('开始时间', { exact: true }).nth(1).fill('22:00')
    await dialog.getByLabel('结束时间', { exact: true }).nth(1).fill('02:00')
    await dialog.getByRole('button', { name: '保存', exact: true }).click()
    await expect(dialog).toHaveCount(0)
    const saved = (await readBot()).workHours
    assert.equal(saved.timeZone, 'Asia/Shanghai')
    assert.equal(saved.windows.length, 2)
    assert.equal(saved.windows[1].startMinute, 1320)
    assert.equal(saved.windows[1].endMinute, 120)
    await page.getByRole('button', { name: /^工作时间/ }).click()
    await dialog.getByLabel('时区', { exact: true }).fill('Europe/London')
    await dialog.getByRole('button', { name: '取消', exact: true }).click()
    assert.deepEqual((await readBot()).workHours, saved)
    checks.push('Working hours save the time zone and multiple/overnight windows; Cancel preserves saved values')
    await page.evaluate(() => window.api.settings.set({ theme: 'light' }))
    await page.reload()
    await openBotSettings()
    assert.deepEqual((await readBot()).workHours, saved)
    assert.deepEqual((await readBot()).launch.ccSwitch, secondBinding.route)
    checks.push('Provider, model and working hours survive renderer reload')
    await page.getByRole('button', { name: /^工作时间/ }).click()
    await page.setViewportSize({ width: 380, height: 800 })
    await page.waitForFunction(() => !document.documentElement.classList.contains('dark'))
    await expect(dialog).toBeVisible()
    await dialog.evaluate(async (element) => {
      await Promise.all(element.getAnimations().map((animation) => animation.finished))
    })
    record.narrowLayout = await dialog.evaluate((element) => {
      const style = getComputedStyle(element)
      return { innerWidth, innerHeight, bounds: element.getBoundingClientRect().toJSON(),
        maxHeight: style.maxHeight, maxWidth: style.maxWidth, transform: style.transform }
    })
    const bounds = await dialog.boundingBox()
    assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= 380 &&
      bounds.y >= 0 && bounds.y + bounds.height <= 800, JSON.stringify(bounds))
    await page.screenshot({ path: path.join(evidence, 'bot-hours-light-narrow.png'), animations: 'disabled' })
    checks.push('Working hours dialog remains inside an actual 380x800 viewport in the light theme')
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.screenshot({ path: path.join(evidence, 'bot-hours-light.png'), animations: 'disabled' })
    await dialog.getByRole('button', { name: '取消', exact: true }).click()
    await page.locator('button[data-settings-page="agent"]').click()
    await page.getByRole('button', { name: /API 提供商与模型/ }).click()
    await page.screenshot({ path: path.join(evidence, 'bot-provider-light.png'), animations: 'disabled' })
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
    if (app) await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile })
    record.processExited =
      !processHandle || processHandle.exitCode !== null || processHandle.signalCode !== null
    rmSync(temporary, { recursive: true, force: true })
    record.profileRemoved = !existsSync(temporary)
    writeFileSync(
      path.join(evidence, packaged ? 'packaged-ui-result.json' : 'ui-result.json'),
      JSON.stringify(record, null, 2) + '\n'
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
