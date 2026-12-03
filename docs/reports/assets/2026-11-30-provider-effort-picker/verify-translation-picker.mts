import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { getElectronIsolatedKeychainArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args.ts'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown.ts'
import { createCodeThemeFixture } from '../2026-11-28-code-themes-conversations/code-theme-fixture.ts'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime.ts'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes.ts'
import { createPickerNativeHistory } from '../2026-11-28-model-picker-repair/picker-electron-runtime.ts'

import {
  codexName,
  claudeName,
  manualName,
  codexModels,
  claudeModel,
  manualModel,
  key,
  translated,
  viewport,
  requests,
  seedDatabase,
  respond
} from './translation-loopback-fixture.mts'

const [bundle, destination] = process.argv.slice(2)
assert.ok(
  bundle?.endsWith('.app') && destination,
  'Supply a Tavro .app and a new evidence directory'
)
const executable = path.resolve(bundle, 'Contents/MacOS/Tavro')
assert.ok(existsSync(executable), 'The selected bundle has no Tavro executable')
const evidence = path.resolve(destination)
mkdirSync(path.dirname(evidence), { recursive: true })
mkdirSync(evidence)
const temporary = mkdtempSync('/private/tmp/dravion-translation-picker-')
const profile = path.join(temporary, 'profile')
const tracker = createOwnedProcessTracker(temporary)
const serverErrors: string[] = []
const checks: string[] = []
const record: Record<string, unknown> = {
  passed: false,
  viewport,
  syntheticState: true,
  checks,
  requests,
  serverErrors
}
let app: ElectronApplication | undefined
let page: Page | undefined
let failure: unknown
const server = createServer((request, response) => {
  void respond(request, response).catch((error: unknown) => {
    serverErrors.push(String(error))
    response.writeHead(500).end()
  })
})
const keepAlive = setInterval(() => {}, 1_000)

try {
  await new Promise<void>((resolve, reject) =>
    server.once('error', reject).listen(0, '127.0.0.1', resolve)
  )
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const base = `http://127.0.0.1:${address.port}`
  const fixtureBundle = path.join(temporary, 'Fixture Preparation.app')
  const macos = path.join(fixtureBundle, 'Contents/MacOS')
  mkdirSync(macos, { recursive: true })
  symlinkSync(executable, path.join(macos, 'Dravion'))
  symlinkSync(
    path.resolve(bundle, 'Contents/Resources'),
    path.join(fixtureBundle, 'Contents/Resources')
  )
  const fixture = createCodeThemeFixture(process.cwd(), fixtureBundle, temporary)
  seedDatabase(fixture.databasePath, base)
  const stateFile = path.join(profile, 'orca-data.json')
  const preferences = JSON.parse(readFileSync(stateFile, 'utf8'))
  preferences.settings.theme = 'light'
  writeFileSync(stateFile, JSON.stringify(preferences))
  app = await _electron.launch({
    executablePath: executable,
    args: [
      ...getElectronIsolatedKeychainArgs(),
      '-ApplePersistenceIgnoreState',
      'YES',
      `--user-data-dir=${profile}`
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
  assert.equal(launch.home, path.join(profile, 'home'))
  assert.equal(launch.hidden, true)
  record.launch = { version: launch.version, hidden: launch.hidden }
  const renderer = await app.firstWindow()
  page = renderer
  renderer.setDefaultTimeout(15_000)
  await renderer.setViewportSize(viewport)
  const runtime = await createCodeThemeRuntime(renderer, temporary, evidence)
  const { tab } = await createPickerNativeHistory(runtime)
  const pane = runtime.pane(tab)
  const editor = runtime.editor(tab)
  const state = () => renderer.evaluate(() => window.api.nativeChatTranslation!.state())
  const translate = async (text: string, endpoint: string, model: string) => {
    const before = requests.length
    const result = await renderer.evaluate(
      (input) => window.api.nativeChatTranslation!.outgoing(input),
      { id: randomUUID(), text }
    )
    assert.deepEqual(result, { state: 'translated', text: translated })
    assert.deepEqual(requests.slice(before), [
      { endpoint, model, stream: true, credentialMatches: true }
    ])
  }
  await renderer.evaluate(() => window.api.nativeChatTranslation!.setFlag('outgoing', true))
  assert.equal((await state()).source, null)
  const draft = '这是本地翻译设置测试草稿。'
  await editor.fill(draft)
  await pane.getByRole('button', { name: '发送', exact: true }).click()
  const settingsShortcut = renderer
    .locator('[data-notice-kind="error"]')
    .filter({
      hasText: '请在聊天设置中选择翻译 API。'
    })
    .getByRole('button', { name: '设置', exact: true })
  const settings = renderer.locator('#chat-translation')
  const provider = settings.getByRole('combobox', { name: '翻译供应商', exact: true })
  const model = settings.getByRole('combobox', { name: '翻译模型', exact: true })
  const list = renderer.getByRole('listbox')
  const manualForm = settings.locator('form')
  const openSettings = async () => {
    await settingsShortcut.click()
    await expect(provider).toBeInViewport()
    await expect(manualForm).toHaveCount(0)
  }
  const providerOption = (name: string) => list.getByRole('option', { name, exact: true })
  const chooseProvider = async (name: string) => {
    await provider.click()
    await providerOption(name).click()
  }

  await openSettings()
  await provider.click()
  await expect(
    list.getByRole('group', { name: 'Codex', exact: true }).getByRole('option', { name: codexName })
  ).toBeEnabled()
  await expect(
    list
      .getByRole('group', { name: 'Claude', exact: true })
      .getByRole('option', { name: claudeName })
  ).toBeEnabled()
  await expect(providerOption('手动配置…')).toBeVisible()
  await list.screenshot({
    path: path.join(evidence, 'translation-menu-light.png'),
    animations: 'disabled'
  })
  await providerOption(codexName).click()
  await model.click()
  await list.getByRole('option', { name: codexModels[1], exact: true }).click()
  await expect(provider).toContainText(codexName)
  await expect(model).toContainText(codexModels[1])
  await expect
    .poll(async () => (await state()).source)
    .toMatchObject({ kind: 'cc-switch', app: 'codex', model: codexModels[1] })
  await settings.screenshot({
    path: path.join(evidence, 'translation-selected-light.png'),
    caret: 'hide',
    animations: 'disabled'
  })
  await translate('检查已选中的第二个模型。', '/codex/v1/responses', codexModels[1])
  await chooseProvider(claudeName)
  await expect
    .poll(async () => (await state()).source)
    .toMatchObject({ kind: 'cc-switch', app: 'claude', model: claudeModel })
  await translate('检查另一个客户端的合成模型。', '/claude/v1/messages', claudeModel)
  checks.push(
    'Grouped API sources and selected model confirmed by real Responses and Anthropic requests to loopback'
  )

  const beforeCancel = await state()
  await chooseProvider('手动配置…')
  const name = manualForm.getByLabel('配置名称', { exact: true })
  await name.fill('Discarded translation draft')
  await manualForm.getByRole('button', { name: '取消', exact: true }).click()
  await expect(manualForm).toHaveCount(0)
  await expect(provider).toContainText(claudeName)
  assert.deepEqual(await state(), beforeCancel)
  await chooseProvider('手动配置…')
  await name.fill(manualName)
  await manualForm.getByLabel('API 基础地址', { exact: true }).fill(`${base}/manual/v1`)
  await manualForm.getByLabel('模型 ID', { exact: true }).fill(manualModel)
  await manualForm.getByLabel('API 密钥', { exact: true }).fill(key)
  await manualForm.getByRole('button', { name: '保存并使用', exact: true }).click()
  await expect(manualForm).toHaveCount(0)
  await expect(provider).toContainText(manualName)
  const saved = await state()
  assert.equal(saved.source?.kind, 'profile')
  assert.equal(saved.profiles.length, 1)
  assert.deepEqual(saved.source, { kind: 'profile', id: saved.profiles[0].id })
  assert.equal(saved.profiles[0].model, manualModel)
  assert.equal('key' in saved.profiles[0], false)
  await translate('检查刚刚激活的手动来源。', '/manual/v1/chat/completions', manualModel)
  await renderer.getByRole('button', { name: '关闭设置', exact: true }).click()
  await expect(editor).toHaveText(draft)
  await openSettings()
  await expect(provider).toContainText(manualName)
  assert.deepEqual(await state(), saved)
  await translate('检查重新打开设置后保存的来源。', '/manual/v1/chat/completions', manualModel)
  assert.deepEqual(serverErrors, [])
  checks.push(
    'Manual form is conditional; cancel leaves state and draft intact; save enables the source and reopens with the same model'
  )
  assert.ok(
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
  )
  record.passed = true
} catch (error) {
  failure = error
  record.failure = String(error)
  if (page && !page.isClosed()) {
    try {
      record.shell = await page.locator('body').ariaSnapshot({ timeout: 5_000 })
      await page.screenshot({
        path: path.join(evidence, 'translation-failure.png'),
        timeout: 5_000
      })
    } catch (captureError) {
      record.captureError = String(captureError)
    }
  }
} finally {
  const cleanupErrors: string[] = []
  const noteError = (error: unknown) => cleanupErrors.push(String(error))
  if (app) {
    await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile }).catch(noteError)
  }
  record.cleanup = await tracker.cleanup(profile).catch(noteError)
  server.closeAllConnections()
  if (server.listening) {
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
  record.serverClosed = !server.listening
  rmSync(temporary, { recursive: true, force: true })
  record.temporaryRemoved = !existsSync(temporary)
  if (cleanupErrors.length) {
    record.passed = false
    record.cleanupErrors = cleanupErrors
    failure ??= new Error(cleanupErrors.join('\n'))
  }
  writeFileSync(
    path.join(evidence, 'translation-result.json'),
    `${JSON.stringify(record, null, 2)}\n`
  )
  clearInterval(keepAlive)
}
if (failure) {
  throw failure
}
console.log(JSON.stringify({ passed: record.passed, evidence }))
