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
import { randomUUID } from 'node:crypto'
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
import {
  structuredAgentSessionCreateFingerprint,
  createStructuredAgentSessionOperationId
} from '../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation'

const root = process.cwd()
const evidence = path.resolve(
  process.argv[3] ?? path.join(root, 'docs/reports/assets/2026-11-28-ccs-model-selection')
)
const builtApp = path.resolve(process.argv[2] ?? '.dravion/ccs-selection')
const packaged = builtApp.endsWith('.app')
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')

async function main() {
  mkdirSync(evidence, { recursive: true })
  const temporary = mkdtempSync('/private/tmp/dravion-ccs-models-')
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
    page.setDefaultTimeout(20000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize(record.viewport)
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    record.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((win) => !win.isVisible())
    )
    assert.equal(record.hidden, true)
    record.version = await app.evaluate(({ app }) => app.getVersion())
    assert.equal(await app.evaluate(({ app }) => app.isPackaged), packaged)
    const openModels = async () => {
      if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape')
      await page.getByRole('button', { name: /^模型/ }).first().click()
      await expect(
        page.getByRole('dialog').getByRole('group', { name: 'API 供应商', exact: true })
      ).toBeVisible()
    }
    const pick = async (sessionId: string, source: string, model: string, keyboard = false) => {
      await openModels()
      const sourceButton = page
        .getByRole('dialog')
        .getByRole('button', { name: source, exact: true })
      if (keyboard) {
        await sourceButton.focus()
        await page.keyboard.press('Enter')
      } else await sourceButton.click()
      await expect(sourceButton).toHaveAttribute('aria-pressed', 'true')
      const row =
        source === '客户端当前配置'
          ? page.getByRole('dialog').locator('[role="option"][data-value]').first()
          : page.getByRole('dialog').locator(`[role="option"][data-value="${model}"]`)
      await expect(row).not.toHaveAttribute('aria-disabled', 'true')
      await row.click()
      await expect(
        page.getByRole('dialog').getByRole('group', { name: 'API 供应商', exact: true })
      ).toHaveCount(0)
      const selected = await page.evaluate((id) => window.api.ccSwitch.selection(id), sessionId)
      if (source === '客户端当前配置') {
        assert.equal(selected.route, null)
        await openModels()
        await expect(
          page.getByRole('dialog').locator('[role="option"][aria-current="true"]')
        ).toHaveCount(1)
      } else {
        const providers = await page.evaluate(
          (agent) => window.api.ccSwitch.list(agent),
          selected.route.app
        )
        assert.equal(
          providers.find((provider) => provider.id === selected.route.providerId)?.name,
          source
        )
        assert.equal(selected.route.model, model)
      }
      return selected
    }
    for (const agent of ['claude', 'codex'] as const) {
      const project = path.join(temporary, `${agent}-project`)
      mkdirSync(project)
      writeFileSync(path.join(project, 'README.md'), '# Isolated model picker verification\n')
      const added = await page.evaluate(
        (project) =>
          window.api.runtime.call({
            method: 'repo.add',
            params: { path: project, kind: 'folder' }
          }),
        project
      )
      assert.equal(added.ok, true)
      const worktrees = await page.evaluate(() =>
        window.api.runtime.call({ method: 'worktree.list', params: {} })
      )
      assert.equal(worktrees.ok, true)
      const workspace = worktrees.result.worktrees.find((worktree) => worktree.path === project).id
      await page.reload()
      await page
        .locator('[data-worktree-id]')
        .filter({ hasText: `${agent}-project` })
        .first()
        .click()
      const sessionId = randomUUID()
      const params = {
        worktree: workspace,
        agent,
        envelope: {
          sessionId,
          expectedRuntimeFence: null,
          clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
          payloadFingerprint: structuredAgentSessionCreateFingerprint({
            sessionId,
            worktree: workspace,
            agent
          })
        }
      }
      const created = await page.evaluate(
        (params) => window.api.runtime.call({ method: 'agentSession.create', params }),
        params
      )
      assert.equal(created.ok, true)
      assert.equal(created.result.ok, true)
      await page
        .getByText(agent === 'claude' ? 'Claude Chat' : 'Codex Chat', { exact: true })
        .last()
        .click()
      const providers = await page.evaluate((agent) => window.api.ccSwitch.list(agent), agent)
      assert.equal(providers.length, agent === 'claude' ? 18 : 14)
      const official = providers.find((provider) => provider.authentication === 'official')
      assert.equal(official.name, agent === 'claude' ? 'Claude Official' : 'OpenAI Official')
      await openModels()
      const sources = page
        .getByRole('dialog')
        .getByRole('group', { name: 'API 供应商', exact: true })
      await expect(sources.getByRole('button')).toHaveCount(providers.length + 1)
      await expect(
        page.getByRole('dialog').getByText('正在加载模型…', { exact: true })
      ).toHaveCount(0)
      await page.screenshot({
        path: path.join(evidence, `${packaged ? 'packaged-' : ''}${agent}-sources-dark.png`),
        animations: 'disabled'
      })
      const nativeModel = await page
        .getByRole('dialog')
        .locator('[role="option"][data-value]')
        .first()
        .getAttribute('data-value')
      assert.ok(nativeModel)
      const catalogModel = agent === 'claude' ? 'opus' : 'gpt-5.5'
      await pick(sessionId, '客户端当前配置', nativeModel)
      checks.push(`${agent}: initial client model click and save`)
      await pick(sessionId, official.name, catalogModel, true)
      checks.push(`${agent}: official source keyboard selection and model save`)
      const customModel = agent === 'claude' ? 'fixture-fable' : 'fixture-model'
      await pick(sessionId, 'Fixture API 01', customModel)
      await openModels()
      await page.getByRole('combobox').fill(agent === 'claude' ? '定制 Fable' : '定制 Codex')
      await expect(
        page.getByRole('dialog').locator(`[role="option"][data-value="${customModel}"]`)
      ).toHaveAttribute('aria-current', 'true')
      await page.screenshot({
        path: path.join(evidence, `${packaged ? 'packaged-' : ''}${agent}-custom-model.png`),
        animations: 'disabled'
      })
      await page.keyboard.press('Escape')
      await page.reload()
      assert.equal(
        (await page.evaluate((id) => window.api.ccSwitch.selection(id), sessionId)).route.model,
        customModel
      )
      await pick(sessionId, `Fixture API ${agent === 'claude' ? '16' : '12'}`, catalogModel)
      checks.push(
        `${agent}: custom model search, selection survives reload, last API row selectable`
      )
      await openModels()
      await page
        .getByRole('dialog')
        .getByRole('button', { name: '配置待补全', exact: true })
        .click()
      await expect(
        page
          .getByRole('dialog')
          .getByText('This provider needs an HTTPS API address or a local HTTP endpoint.', {
            exact: true
          })
      ).toBeVisible()
      await page.getByRole('button', { name: '刷新模型来源', exact: true }).click()
      await expect(
        page.getByRole('dialog').getByRole('button', { name: '配置待补全', exact: true })
      ).toHaveAttribute('aria-pressed', 'true')
      await pick(sessionId, '客户端当前配置', nativeModel)
      checks.push(
        `${agent}: invalid source remains visible, refresh retains navigation, restore client route`
      )
      await page.keyboard.press('Escape')
    }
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
    for (const agent of ['Claude', 'Codex']) {
      await page.getByRole('tab', { name: agent, exact: true }).click()
      const panel = page.getByRole('tabpanel')
      await expect(
        panel.getByText(agent === 'Claude' ? 'Claude Official' : 'OpenAI Official', { exact: true })
      ).toBeVisible()
      await expect(
        panel.getByText(agent === 'Claude' ? '18 个已配置来源' : '14 个已配置来源', { exact: true })
      ).toBeVisible()
      await expect(panel.getByText('配置待补全', { exact: true })).toHaveCount(1)
      checks.push(`${agent}: settings contains complete source catalog`)
    }
    await page.screenshot({
      path: path.join(evidence, `${packaged ? 'packaged-' : ''}accounts-dark.png`),
      animations: 'disabled'
    })
    await page.evaluate(() => window.api.settings.set({ theme: 'light' }))
    await page.reload()
    await openAccounts()
    await page.getByRole('tab', { name: 'Codex', exact: true }).click()
    await page.waitForFunction(() => !document.documentElement.classList.contains('dark'))
    await page.setViewportSize({ width: 1000, height: 700 })
    await page.screenshot({
      path: path.join(evidence, `${packaged ? 'packaged-' : ''}accounts-light-compact.png`),
      animations: 'disabled'
    })
    await page.getByRole('button', { name: '返回应用', exact: true }).click()
    await openModels()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'OpenAI Official', exact: true })
      .click()
    const bounds = await page.getByRole('dialog').boundingBox()
    assert.ok(
      bounds &&
        bounds.x >= 0 &&
        bounds.x + bounds.width <= 1000 &&
        bounds.y >= 0 &&
        bounds.y + bounds.height <= 700
    )
    await page.screenshot({
      path: path.join(evidence, `${packaged ? 'packaged-' : ''}codex-sources-light-compact.png`),
      animations: 'disabled'
    })
    checks.push('Light theme and 1000x700 model menu stay inside the viewport')
    assert.deepEqual(readFileSync(databasePath), originalDatabase)
    checks.push('CC Switch database is byte-identical after every selection')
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
