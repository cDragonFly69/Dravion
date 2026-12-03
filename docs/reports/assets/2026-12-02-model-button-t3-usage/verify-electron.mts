import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { getTavroElectronLaunchArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args.ts'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown.ts'
import { createCodeThemeFixture } from '../2026-11-28-code-themes-conversations/code-theme-fixture.ts'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime.ts'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes.ts'
import { createPickerNativeHistory } from '../2026-11-28-model-picker-repair/picker-electron-runtime.ts'
import { signedPickerControls } from '../2026-12-01-model-picker-fidelity/signed-picker-controls.mts'

const root = process.cwd()
const evidence = import.meta.dirname
const dir = mkdtempSync('/private/tmp/dravion-code-theme-model-button-')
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
  const fixture = createCodeThemeFixture(root, path.join(root, 'out'), dir)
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
        modelCatalog: { models: [{ ...model, reasoningLevels: ['low', 'medium', 'high', 'max'] }] }
      }),
      'api-1',
      'codex'
    )
  } finally {
    db.close()
  }
  app = await _electron.launch({
    args: [
      ...getTavroElectronLaunchArgs(path.join(fixture.application, 'out/main/index.js'), false),
      `--user-data-dir=${profile}`
    ],
    env: {
      ...fixture.env,
      TAVRO_USER_DATA_PATH: profile,
      TAVRO_AGENT_CACHE_DIR: path.join(profile, 'agent-cache'),
      TAVRO_BACKGROUND_LAUNCH: '1',
      TAVRO_E2E_HEADLESS: '1',
      NODE_ENV: 'development'
    },
    timeout: 45000
  })
  const identity = await app.evaluate(({ app, BrowserWindow }) => ({
    home: app.getPath('home'),
    hidden: BrowserWindow.getAllWindows().every((w) => !w.isVisible())
  }))
  assert.equal(identity.hidden, true)
  assert.equal(identity.home, path.join(profile, 'home'))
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
  await capture('electron-chat-default')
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
  await capture('electron-chat-selected')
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
  await capture('electron-code-selected')
  record.geometry = { chat: chatBox, code: await trigger.boundingBox() }
  await trigger.click()
  await expect(catalogRow).toHaveAttribute('aria-current', 'true')
  await controls.closeMenu()
  checks.push('The Code sidebar reopens the same selected model in its production picker.')
  record.hiddenAtEnd = await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows().every((w) => !w.isVisible())
  )
  assert.equal(record.hiddenAtEnd, true)
  assert.deepEqual(errors, [])
  record.mainSha256 = createHash('sha256')
    .update(readFileSync(path.join(root, 'out/main/index.js')))
    .digest('hex')
  record.passed = true
} catch (error) {
  record.failure = String(error instanceof Error ? error.stack : error)
  if (page && !page.isClosed()) {
    record.failureUI = await page
      .locator('body')
      .ariaSnapshot({ timeout: 5000 })
      .catch(() => '')
  }
  writeFileSync(path.join(evidence, 'electron.json'), `${JSON.stringify(record, null, 2)}\n`)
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
      writeFileSync(path.join(evidence, 'electron.json'), `${JSON.stringify(record, null, 2)}\n`)
      clearInterval(keepAlive)
    }
  }
}
