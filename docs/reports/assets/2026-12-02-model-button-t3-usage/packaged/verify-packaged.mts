import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { getElectronIsolatedKeychainArgs } from '../../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args.ts'
import { closeElectronAppForE2E } from '../../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown.ts'
import { createCodeThemeFixture } from '../../2026-11-28-code-themes-conversations/code-theme-fixture.ts'
import { createCodeThemeRuntime } from '../../2026-11-28-code-themes-conversations/code-theme-runtime.ts'
import { createOwnedProcessTracker } from '../../2026-11-28-code-themes-conversations/code-theme-processes.ts'
import { createPickerNativeHistory } from '../../2026-11-28-model-picker-repair/picker-electron-runtime.ts'
import { signedPickerControls } from '../../2026-12-01-model-picker-fidelity/signed-picker-controls.mts'

import { seedUsageLedger, verifySettingsUsage } from './verify-settings-usage.mts'
import { captureModelStatus, declareModelStatus, fullModelEfforts } from './verify-model-status.mts'

const [build, expectedVersion, expectedSha, expectedCdHash, scenario] = process.argv.slice(2)
assert.ok(scenario === undefined || scenario === 'full-status')
const fullStatus = scenario === 'full-status'
assert.ok(build && path.isAbsolute(build), 'Pass the absolute candidate bundle path')
assert.ok(expectedVersion, 'Pass the expected signed bundle version')
assert.match(expectedSha ?? '', /^[0-9a-f]{64}$/, 'Pass the full app.asar SHA-256')
assert.match(expectedCdHash ?? '', /^[0-9a-f]{40}$/, 'Pass the expected candidate CDHash')
const candidate = realpathSync(build)
assert.ok(candidate.startsWith('/private/tmp/'), 'The test candidate must be staged under /private/tmp')
assert.equal(path.basename(candidate), 'Tavro.app')
const executable = path.join(candidate, 'Contents/MacOS/Tavro')
const asar = path.join(candidate, 'Contents/Resources/app.asar')
const sha256 = createHash('sha256').update(readFileSync(asar)).digest('hex')
assert.equal(sha256, expectedSha, 'The staged archive changed')
const readInfo = (key: string) =>
  execFileSync('/usr/bin/plutil', ['-extract', key, 'raw', path.join(candidate, 'Contents/Info.plist')], {
    encoding: 'utf8', timeout: 5000
  }).trim()
assert.equal(readInfo('CFBundleShortVersionString'), expectedVersion)
const bundleVersion = readInfo('CFBundleVersion')
const signature = spawnSync('/usr/bin/codesign', ['-d', '--verbose=4', candidate], {
  encoding: 'utf8', timeout: 10000
})
assert.equal(signature.status, 0, signature.error?.message ?? signature.stderr)
const signedIdentifier = /^Identifier=(.+)$/m.exec(signature.stderr)?.[1]
const cdHash = /^CDHash=([0-9a-f]+)$/m.exec(signature.stderr)?.[1]
assert.equal(signedIdentifier, readInfo('CFBundleIdentifier'))
assert.equal(cdHash, expectedCdHash, 'The staged signature changed')
const root = process.cwd()
const evidence = fullStatus ? path.join(import.meta.dirname, 'full-status') : import.meta.dirname
if (fullStatus) mkdirSync(evidence, { recursive: true })
const dir = mkdtempSync('/private/tmp/dravion-code-theme-packaged-model-button-')
const tracker = createOwnedProcessTracker(dir)
// Electron shutdown polls with unref'ed timers after the last window closes.
const keepAlive = setInterval(() => {}, 1000)
const profile = path.join(dir, 'profile')
const viewport = { width: 1440, height: 960 }
const errors: string[] = []
const checks: string[] = []
const record: Record<string, unknown> = {
  passed: false,
  syntheticData: true,
  viewport,
  errors,
  checks
}
const model = { id: 'gpt-5.6-sol', displayName: 'GPT-5.6 Sol' }
const server = createServer((req, res) => {
  if (req.url !== '/v1/models') {
    return res.writeHead(404).end()
  }
  res
    .writeHead(200, { 'content-type': 'application/json' })
    .end(JSON.stringify({ data: [{ id: model.id, display_name: model.displayName }] }))
})
let app: ElectronApplication | undefined
let page: Page | undefined
try {
  const fixtureBundle = path.join(dir, 'Fixture Preparation.app')
  mkdirSync(path.join(fixtureBundle, 'Contents/MacOS'), { recursive: true })
  symlinkSync(executable, path.join(fixtureBundle, 'Contents/MacOS/Dravion'))
  symlinkSync(path.join(candidate, 'Contents/Resources'), path.join(fixtureBundle, 'Contents/Resources'))
  const fixture = createCodeThemeFixture(root, fixtureBundle, dir)
  if (fullStatus) declareModelStatus(dir, model)
  const usageLedger = seedUsageLedger(fixture.isolation.isolatedHome, dir)
  const oldState = path.join(profile, 'orca-data.json')
  const state = JSON.parse(readFileSync(oldState, 'utf8'))
  for (const [agent, env] of Object.entries(state.settings.agentDefaultEnv)) {
    state.settings.agentDefaultEnv[agent] = Object.fromEntries(
      Object.entries(env as Record<string, string>).map(([key, value]) => [
        key.replace(/^ORCA_/, 'TAVRO_'),
        value
      ])
    )
    const command = path.join(dir, 'bin', agent)
    writeFileSync(command, readFileSync(command, 'utf8').replaceAll('ORCA_', 'TAVRO_'), {
      mode: 0o700
    })
  }
  writeFileSync(path.join(profile, 'tavro-data.json'), JSON.stringify(state))
  rmSync(oldState)
  await new Promise<void>((resolve, reject) =>
    server.once('error', reject).listen(0, '127.0.0.1', resolve)
  )
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const source = 'Model Button Fixture'
  const base = `http://127.0.0.1:${address.port}/v1`
  const db = new DatabaseSync(fixture.databasePath)
  try {
    db.prepare('UPDATE providers SET name=?, settings_config=? WHERE id=? AND app_type=?').run(
      source,
      JSON.stringify({
        auth: { OPENAI_API_KEY: 'synthetic-local-fixture' },
        config: `model="gpt-5.6-sol"\nmodel_provider="test"\n[model_providers.test]\nbase_url="${base}"\nwire_api="responses"`,
        modelCatalog: { models: [{ ...model, reasoningLevels: fullStatus ? fullModelEfforts : ['low', 'medium', 'high', 'max'] }] }
      }),
      'api-1',
      'codex'
    )
  } finally {
    db.close()
  }
  app = await _electron.launch({
    executablePath: executable,
    args: [
      ...getElectronIsolatedKeychainArgs(),
      '-ApplePersistenceIgnoreState', 'YES',
      '--disable-background-networking',
      '--proxy-server=127.0.0.1:9',
      '--proxy-bypass-list=localhost;127.0.0.1;[::1]',
      `--user-data-dir=${profile}`
    ],
    env: {
      ...fixture.env,
      OPENCODE_DB: usageLedger.database,
      TAVRO_USER_DATA_PATH: profile,
      TAVRO_AGENT_CACHE_DIR: path.join(profile, 'agent-cache'),
      TAVRO_BACKGROUND_LAUNCH: '1',
      TAVRO_E2E_HEADLESS: '1',
      HTTP_PROXY: 'http://127.0.0.1:9',
      HTTPS_PROXY: 'http://127.0.0.1:9',
      NO_PROXY: 'localhost,127.0.0.1,::1',
      NODE_USE_ENV_PROXY: '1',
      NODE_ENV: 'development'
    },
    timeout: 45000
  })
  const identity = await app.evaluate(({ app, BrowserWindow }) => ({
    isPackaged: app.isPackaged,
    executable: process.execPath,
    applicationPath: app.getAppPath(),
    version: app.getVersion(),
    userData: app.getPath('userData'),
    home: app.getPath('home'),
    hidden: BrowserWindow.getAllWindows().every((w) => !w.isVisible())
  }))
  assert.equal(identity.hidden, true)
  assert.equal(identity.isPackaged, true)
  assert.equal(realpathSync(identity.executable), executable)
  assert.equal(realpathSync(identity.applicationPath), asar)
  assert.equal(realpathSync(identity.userData), profile)
  assert.equal(identity.version, expectedVersion)
  assert.equal(identity.home, path.join(profile, 'home'))
  record.launch = {
    candidate, executable: identity.executable, appPath: identity.applicationPath, sha256,
    signedIdentifier, cdHash, version: identity.version, bundleVersion, isPackaged: identity.isPackaged,
    isolatedHome: true, isolatedUserData: true, hidden: identity.hidden,
    modelEndpoint: 'loopback', chromiumProxy: 'loopback-only bypass', nodeProxy: 'loopback-only bypass'
  }
  page = await app.firstWindow()
  page.setDefaultTimeout(15000)
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize(viewport)
  const runtime = await createCodeThemeRuntime(page, dir, evidence)
  const history = await createPickerNativeHistory(runtime)
  const controls = signedPickerControls(page, runtime, history.tab, evidence)
  const trigger = runtime.pane(history.tab).locator('button[data-model-picked]')
  const capture = async (name: string) => {
    await page!.mouse.move(1, 1)
    await trigger.screenshot({ path: path.join(evidence, `${name}.png`), animations: 'disabled' })
  }
  await expect(trigger).toHaveAttribute('data-model-picked', 'false')
  assert.equal(await trigger.locator('svg').count(), 0)
  record.defaultLabel = await trigger.innerText()
  if (!fullStatus) {
    await capture('chat-default-button')
    await page.screenshot({ path: path.join(evidence, 'chat-default.png'), caret: 'hide' })
  }
  checks.push('Chat shows only text after a scripted turn that reported a model.')
  await controls.openSources()
  await controls.sourceButton({ app: 'codex', name: source }).click()
  await expect(runtime.pane(history.tab).getByRole('button', { name: /^API/ })).toContainText(
    source
  )
  await expect(trigger).toHaveAttribute('data-model-picked', 'false')
  if (!(await controls.search.isVisible())) {
    if (await controls.dialog.isVisible()) {
      await controls.closeMenu()
    }
    await trigger.click()
  }
  await expect(controls.search).toBeVisible()
  const catalogRow = controls.modelMenu.locator(`[role="option"][data-value="${model.id}"]`)
  await controls.search.fill(model.id)
  await expect(catalogRow).toBeVisible()
  const catalogLabel = await catalogRow.locator('[translate="no"]').first().innerText()
  await catalogRow.click()
  await expect(trigger).toHaveAttribute('data-model-picked', 'true')
  await expect
    .poll(async () => (await runtime.selection(history.sessionId)).route?.model)
    .toBe(model.id)
  if (await controls.dialog.isVisible()) {
    await controls.search.fill('')
    await controls.closeMenu()
  }
  await expect(trigger.locator('[data-model-trigger-name]')).toHaveText(catalogLabel)
  record.selectedModel = { id: model.id, label: catalogLabel }
  if (fullStatus) {
    await captureModelStatus(page, trigger, controls, runtime, history.sessionId, model.id, evidence, record)
    checks.push('The real model menu applied Max and Fast. All five meter bars and the Fast lightning are visible on the desktop button.')
  } else {
    await capture('chat-selected-button')
    await page.screenshot({ path: path.join(evidence, 'chat-selected.png'), caret: 'hide' })
    const chatBox = await trigger.boundingBox()
    assert.equal(chatBox?.height, 36)
    checks.push(
      'Choosing only the source keeps text. Choosing a model saves the route and displays the capsule.'
    )
    await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
    const frame = page.frameLocator('[data-code-mode] iframe')
    await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60000 })
    const decline = frame.getByRole('button', { name: /No, I don.t trust/ })
    if (await decline.count()) {
      await decline.click()
    }
    await expect(trigger).toHaveAttribute('data-model-picked', 'true')
    await expect(trigger.locator('[data-model-trigger-name]')).toHaveText(catalogLabel)
    await capture('code-selected-button')
    await page.screenshot({ path: path.join(evidence, 'code-selected.png'), caret: 'hide' })
    record.geometry = { chat: chatBox, code: await trigger.boundingBox() }
    await trigger.click()
    await expect(catalogRow).toHaveAttribute('aria-current', 'true')
    await controls.closeMenu()
    checks.push('The Code sidebar reopens the same selected model in its production picker.')
    await page.getByRole('button', { name: 'Tavro 协作', exact: true }).click()
    record.usage = await verifySettingsUsage(page, evidence, usageLedger)
  }
  record.hiddenAtEnd = await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows().every((w) => !w.isVisible())
  )
  assert.equal(record.hiddenAtEnd, true)
  assert.deepEqual(errors, [])
  record.passed = true
} catch (error) {
  record.failure = String(error instanceof Error ? error.stack : error)
  if (page && !page.isClosed()) {
    record.failureUI = await page
      .locator('body')
      .ariaSnapshot({ timeout: 5000 })
      .catch(() => '')
  }
  writeFileSync(path.join(evidence, 'packaged-ui.json'), `${JSON.stringify(record, null, 2)}\n`)
  throw error
} finally {
  try {
    if (server.listening) {
      await new Promise<void>((resolve) => {
        server.close(() => resolve())
        server.closeAllConnections()
      })
    }
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile })
    }
  } finally {
    try {
      const cleanup = await tracker.cleanup(profile)
      record.cleanup = { observed: cleanup.observed.length, remaining: cleanup.remaining.length }
      assert.equal(cleanup.remaining.length, 0)
    } finally {
      rmSync(dir, { recursive: true, force: true })
      record.temporaryRemoved = !existsSync(dir)
      writeFileSync(path.join(evidence, 'packaged-ui.json'), `${JSON.stringify(record, null, 2)}\n`)
      clearInterval(keepAlive)
    }
  }
}
