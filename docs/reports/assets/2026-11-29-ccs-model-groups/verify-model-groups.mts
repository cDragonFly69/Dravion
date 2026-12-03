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
import { DatabaseSync } from 'node:sqlite'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { createFreeModelFixture } from '../2026-11-28-free-model-routing/free-model-fixture'
import { createRoutingChat } from '../2026-11-28-free-model-routing/routing-app-runtime'
import { messageHistory } from '../2026-11-28-model-picker-repair/picker-electron-runtime'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes'
import { assertElectronResolvedIsolatedHome } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import {
  getElectronIsolatedKeychainArgs,
  getOrcaElectronLaunchArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = process.cwd()
const build = path.resolve(process.argv[2] ?? 'out')
const evidence = path.resolve(process.argv[3] ?? path.join(import.meta.dirname, 'app'))
const viewport = { width: 1440, height: 900 }
const temporary = mkdtempSync('/private/tmp/dravion-code-theme-ccs-model-groups-')
const { fixture } = createFreeModelFixture(root, build, temporary)
const tracker = createOwnedProcessTracker(temporary)
const record = {
  passed: false,
  build,
  viewport,
  checks: [] as string[],
  errors: [] as string[],
  boundary:
    'Real hidden Electron, IPC, configuration reader, session persistence and CLI launch. Synthetic CCS database and scripted CLI; no paid requests or real user data.'
} as Record<string, unknown> & { passed: boolean; checks: string[]; errors: string[] }
mkdirSync(evidence, { recursive: true })

const db = new DatabaseSync(fixture.databasePath)
for (const [app, id] of [
  ['codex', 'api-1'],
  ['codex', 'api-2'],
  ['codex', 'api-3'],
  ['claude', 'api-1']
]) {
  const row = db
    .prepare('SELECT settings_config FROM providers WHERE app_type=? AND id=?')
    .get(app, id)!
  const settings = JSON.parse(String(row.settings_config))
  if (app === 'claude') {
    settings.env.ANTHROPIC_MODEL = 'vendor/claude-mapped'
    settings.env.ANTHROPIC_DEFAULT_FABLE_MODEL = 'vendor/claude-mapped'
    settings.env.ANTHROPIC_DEFAULT_FABLE_MODEL_NAME = '映射 Claude'
    settings.env.ANTHROPIC_DEFAULT_OPUS_MODEL = 'deepseek-v4-pro[1M]'
    settings.env.ANTHROPIC_DEFAULT_OPUS_MODEL_NAME = 'DeepSeek 映射'
  } else if (id === 'api-3') {
    settings.config = settings.config.replace('model="fixture-model"\n', '')
    delete settings.modelCatalog
  } else {
    const model = id === 'api-1' ? 'vendor/mapped-codex' : 'vendor/second-only'
    settings.config = settings.config.replace('fixture-model', model)
    settings.modelCatalog.models =
      id === 'api-1'
        ? [
            { model, displayName: '映射 Codex', reasoningLevels: ['low', 'high'] },
            { model: 'gpt-5.5', displayName: 'GPT 映射别名', reasoningLevels: ['high'] },
            ...Array.from({ length: 16 }, (_, i) => ({
              model: `vendor/extra-${i}`,
              displayName: `供应商模型 ${i}`
            }))
          ]
        : [{ model, displayName: '第二供应商模型' }]
  }
  db.prepare('UPDATE providers SET settings_config=? WHERE app_type=? AND id=?').run(
    JSON.stringify(settings),
    app,
    id
  )
}
db.close()
let originalDatabase = readFileSync(fixture.databasePath)
let app: ElectronApplication | undefined
let page: Page | undefined
let child
const keepAlive = setInterval(() => {}, 1000)

async function main() {
  try {
    app = await _electron.launch({
      ...(fixture.packaged ? { executablePath: path.join(build, 'Contents/MacOS/Dravion') } : {}),
      args: [
        ...(fixture.packaged
          ? [...getElectronIsolatedKeychainArgs(), '-ApplePersistenceIgnoreState', 'YES']
          : getOrcaElectronLaunchArgs(path.join(fixture.application, 'out/main/index.js'), false)),
        `--user-data-dir=${fixture.profile}`
      ],
      env: {
        ...fixture.env,
        ORCA_BACKGROUND_LAUNCH: '1',
        ORCA_E2E_HEADLESS: '1',
        NODE_ENV: 'development'
      },
      timeout: 45000
    })
    child = app.process()
    tracker.observe()
    assertElectronResolvedIsolatedHome(
      await app.evaluate(({ app }) => app.getPath('home')),
      fixture.isolation
    )
    record.identity = await app.evaluate(({ app }) => ({
      name: app.getName(),
      version: app.getVersion(),
      packaged: app.isPackaged
    }))
    await app.evaluate('globalThis.__name = (value) => value')
    page = await app.firstWindow({ timeout: 30000 })
    page.setDefaultTimeout(12000)
    page.on('pageerror', (error) => record.errors.push(error.message))
    await page.setViewportSize(viewport)
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    const runtime = await createCodeThemeRuntime(page, temporary, evidence)
    const tab = await createRoutingChat(runtime)
    await runtime.activate(tab)
    const close = async () => {
      if (await page!.getByRole('dialog').count()) await page!.keyboard.press('Escape')
    }
    const open = async (target = tab) => {
      await close()
      await runtime.pane(target).getByRole('button', { name: /^模型/ }).click()
      await expect(
        page!.getByRole('group', { name: 'API 供应商与订阅账号', exact: true })
      ).toBeVisible()
    }
    const selectSource = async (name: string, target = tab, persist = true) => {
      await page!.getByRole('button', { name, exact: true }).click()
      const providers = await page!.evaluate(
        (agent) => window.api.ccSwitch.list(agent),
        target === tab ? 'codex' : 'claude'
      )
      const id = providers.find((provider) => provider.name === name)!.id
      if (persist)
        await expect
          .poll(async () => (await runtime.selection(target.sessionId)).route?.providerId)
          .toBe(id)
      return id
    }
    const sourceGroup = () =>
      page!
        .locator('[cmdk-group]')
        .filter({ has: page!.locator('[cmdk-group-heading]', { hasText: 'CCS 模型' }) })
    const option = (model: string) =>
      page!.locator(`[cmdk-item][data-value=${JSON.stringify(`ccs:${model}`)}]`)
    const sourceSection = () => page!.locator('[data-model-section="ccs"]')
    const officialSection = () => page!.locator('[data-model-section="official"]')
    await open()
    await expect(page.getByText('Codex 官方模型', { exact: true })).toBeVisible()
    await expect(page.getByText('Claude Code 官方模型', { exact: true })).toHaveCount(0)
    await selectSource('Fixture Codex API 01', tab, false)
    await expect(option('vendor/mapped-codex')).toContainText('映射 Codex')
    await expect(option('vendor/mapped-codex')).toContainText('vendor/mapped-codex')
    const official = page
      .locator('[cmdk-group]')
      .filter({ has: page.locator('[cmdk-group-heading]', { hasText: 'Codex 官方模型' }) })
    await expect(official.locator('[data-value="gpt-5.5"]')).toHaveCount(1)
    await expect(option('gpt-5.5')).toContainText('GPT 映射别名')
    const bounds = {
      official: await officialSection().boundingBox(),
      source: await sourceSection().boundingBox()
    }
    assert.ok(bounds.official && bounds.source)
    assert.ok(bounds.source.y >= bounds.official.y + bounds.official.height - 2)
    assert.ok(bounds.source.height >= 180)
    assert.ok((await option('vendor/mapped-codex').boundingBox())!.height >= 44)
    record.bounds = bounds
    await runtime.shot('01-codex-groups-light')
    await sourceSection().hover()
    await page.mouse.wheel(0, 400)
    await expect
      .poll(() => sourceSection().evaluate((element) => element.scrollTop))
      .toBeGreaterThan(0)
    assert.equal(await officialSection().evaluate((element) => element.scrollTop), 0)
    await page.getByRole('combobox').fill('映射 Codex')
    await expect(option('vendor/mapped-codex')).toBeVisible()
    await expect(page.getByRole('option', { name: /使用模型 ID/ })).toHaveCount(0)
    await page.getByRole('combobox').fill('vendor/mapped-codex')
    await expect(option('vendor/mapped-codex')).toBeVisible()
    await page.getByRole('combobox').fill('映射 Codex')
    await page.getByRole('combobox').press('ArrowDown')
    await page.getByRole('combobox').press('Enter')
    await expect
      .poll(async () => (await runtime.selection(tab.sessionId)).route?.model)
      .toBe('vendor/mapped-codex')
    await page.getByRole('slider', { name: '思考等级', exact: true }).press('End')
    await expect
      .poll(async () => (await runtime.selection(tab.sessionId)).route?.effort)
      .toBe('high')
    await close()
    await runtime.editor(tab).fill('Synthetic mapped-model acceptance')
    await runtime.pane(tab).getByRole('button', { name: '发送', exact: true }).click()
    await expect
      .poll(
        async () =>
          messageHistory(await runtime.history(tab.sessionId)).filter(
            (item) => item.body.kind === 'message' && item.body.role === 'assistant'
          ).length
      )
      .toBe(1)
    await expect.poll(async () => (await runtime.selection(tab.sessionId)).canChange).toBe(true)
    const reports = readdirSync(fixture.reports)
      .filter((file) => file.startsWith('codex-') && file.endsWith('.json'))
      .map((file) => JSON.parse(readFileSync(path.join(fixture.reports, file), 'utf8')))
    const launched = reports.find(
      (entry) =>
        entry.sessionId === tab.sessionId &&
        entry.turns?.some((turn) => turn.model === 'vendor/mapped-codex')
    )
    assert.ok(launched)
    assert.equal(launched.endpoint, 'https://fixture.invalid/v1')
    assert.equal(launched.apiCredential, true)
    record.codexLaunch = launched
    record.checks.push(
      'Official and selected-provider groups remain visible, aliases and literal IDs are searchable, configured duplicate IDs remain separate, model and effort reach the actual CLI launch'
    )

    await runtime.editor(tab).fill('Draft survives model selection and reload')
    await page.reload()
    await runtime.activate(tab)
    await expect(runtime.editor(tab)).toHaveText('Draft survives model selection and reload')
    assert.equal((await runtime.selection(tab.sessionId)).route?.model, 'vendor/mapped-codex')
    assert.equal((await runtime.selection(tab.sessionId)).route?.effort, 'high')
    await open()
    await selectSource('Fixture Codex API 02')
    await expect(option('vendor/second-only')).toBeVisible()
    await expect(option('vendor/mapped-codex')).toHaveCount(0)
    await expect(option('gpt-5.5')).toHaveCount(0)
    assert.equal(readFileSync(fixture.databasePath).equals(originalDatabase), true)
    const refreshDb = new DatabaseSync(fixture.databasePath)
    const refreshRow = refreshDb
      .prepare('SELECT settings_config FROM providers WHERE app_type=? AND id=?')
      .get('codex', 'api-2')!
    const refreshed = JSON.parse(String(refreshRow.settings_config))
    refreshed.modelCatalog.models.push({ model: 'vendor/refreshed', displayName: '刷新读取的模型' })
    refreshDb
      .prepare('UPDATE providers SET settings_config=? WHERE app_type=? AND id=?')
      .run(JSON.stringify(refreshed), 'codex', 'api-2')
    refreshDb.close()
    originalDatabase = readFileSync(fixture.databasePath)
    await page.getByRole('button', { name: '刷新模型来源', exact: true }).click()
    await expect(option('vendor/refreshed')).toBeVisible()
    await selectSource('Fixture Codex API 03')
    await expect(
      page.getByText('此供应商未在 CCS 中配置模型，可在搜索框输入模型 ID 使用。', { exact: true })
    ).toBeVisible()
    await page.getByRole('combobox').fill('arbitrary/unlisted')
    await page.getByRole('option', { name: /使用模型 ID/ }).click()
    await expect
      .poll(async () => (await runtime.selection(tab.sessionId)).route?.model)
      .toBe('arbitrary/unlisted')
    await open()
    await page.getByRole('button', { name: /alpha@example.test/ }).click()
    await expect
      .poll(async () => (await runtime.selection(tab.sessionId)).route?.providerId)
      .toBe('account:alpha')
    await expect(sourceGroup()).toHaveCount(0)
    record.checks.push(
      'Provider switching excludes other providers, empty CCS catalogs retain explicit custom model entry, official accounts stay selectable, route/effort/draft survive reload'
    )

    await selectSource('Fixture Codex API 01')
    await page.evaluate(() => window.api.settings.set({ theme: 'dark' }))
    await page.reload()
    await runtime.activate(tab)
    await open()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await expect(officialSection().locator('[data-value="arbitrary/unlisted"]')).toHaveCount(0)
    await runtime.shot('02-codex-groups-dark')
    await page.setViewportSize({ width: 760, height: 620 })
    const popup = await page.getByRole('dialog').boundingBox()
    assert.ok(
      popup &&
        popup.x >= 0 &&
        popup.y >= 0 &&
        popup.x + popup.width <= 761 &&
        popup.y + popup.height <= 621
    )
    await expect(option('vendor/mapped-codex')).toBeVisible()
    await runtime.shot('03-compact-menu')
    await page.setViewportSize(viewport)
    await close()
    const claude = await createRoutingChat(runtime, 'claude')
    await runtime.activate(claude)
    await open(claude)
    await selectSource('Fixture Claude API 01', claude, false)
    await expect(page.getByText('Claude Code 官方模型', { exact: true })).toBeVisible()
    await expect(option('vendor/claude-mapped')).toContainText('映射 Claude')
    await expect(option('deepseek-v4-pro[1M]')).toContainText('DeepSeek 映射')
    await runtime.shot('04-claude-mappings')
    await page.getByRole('combobox').fill('vendor/claude-mapped')
    await option('vendor/claude-mapped').click()
    await expect
      .poll(async () => (await runtime.selection(claude.sessionId)).route?.model)
      .toBe('vendor/claude-mapped')
    await close()
    await runtime.editor(claude).fill('Synthetic Claude mapped-model acceptance')
    await runtime.pane(claude).getByRole('button', { name: '发送', exact: true }).click()
    await expect
      .poll(
        async () =>
          messageHistory(await runtime.history(claude.sessionId)).filter(
            (item) => item.body.kind === 'message' && item.body.role === 'assistant'
          ).length
      )
      .toBe(1)
    const claudeReports = readdirSync(fixture.reports)
      .filter((file) => file.startsWith('claude-') && file.endsWith('.json'))
      .map((file) => JSON.parse(readFileSync(path.join(fixture.reports, file), 'utf8')))
    assert.ok(
      claudeReports.some(
        (entry) =>
          entry.sessionId === claude.sessionId &&
          entry.apiCredential &&
          entry.turns?.some((turn) => turn.model === 'vendor/claude-mapped')
      )
    )
    record.checks.push(
      'Light/dark and compact layout pass; Claude environment mappings retain names, IDs and CLI routing'
    )
    assert.equal(readFileSync(fixture.databasePath).equals(originalDatabase), true)
    record.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
    assert.equal(record.hidden, true)
    assert.deepEqual(record.errors, [])
    record.passed = true
  } catch (error) {
    record.failure = error instanceof Error ? error.stack : String(error)
    if (page && !page.isClosed()) {
      await page.screenshot({ path: path.join(evidence, 'failure.png') })
      writeFileSync(
        path.join(evidence, 'failure-aria.txt'),
        await page.locator('body').ariaSnapshot()
      )
    }
    throw error
  } finally {
    if (app) await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: fixture.profile })
    const cleanup = await tracker.cleanup(fixture.profile)
    record.processCleanup = {
      observedCount: cleanup.observed.length,
      remaining: cleanup.remaining,
      observationErrors: cleanup.observationErrors,
      scope: cleanup.scope
    }
    record.processClosed = !child || child.exitCode !== null || child.signalCode !== null
    rmSync(temporary, { recursive: true, force: true })
    record.temporaryRemoved = !existsSync(temporary)
    writeFileSync(path.join(evidence, 'result.json'), `${JSON.stringify(record, null, 2)}\n`)
  }
}
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
