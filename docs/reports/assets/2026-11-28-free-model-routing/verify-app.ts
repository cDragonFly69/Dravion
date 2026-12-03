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
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { createFreeModelFixture } from './free-model-fixture'
import { verifyClaudeRouting } from './verify-claude-routing'
import { messageHistory } from '../2026-11-28-model-picker-repair/picker-electron-runtime'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes'
import { assertElectronResolvedIsolatedHome } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import {
  getElectronIsolatedKeychainArgs,
  getOrcaElectronLaunchArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import { createRoutingChat, routingProviderId } from './routing-app-runtime'

const root = process.cwd()
const build = path.resolve(process.argv[2] ?? 'out')
const evidence = path.resolve(
  process.argv[3] ?? 'docs/reports/assets/2026-11-28-free-model-routing/app'
)
const keepAlive = setInterval(() => {}, 1000)
const viewport = { width: 1440, height: 900 }
async function main() {
  mkdirSync(evidence, { recursive: true })
  const temporary = mkdtempSync('/private/tmp/dravion-code-theme-routing-')
  const { fixture, originalDatabase, accountHomes, claudeHomes } = createFreeModelFixture(
    root,
    build,
    temporary
  )
  const tracker = createOwnedProcessTracker(temporary)
  const record: { passed: boolean; checks: string[]; errors: string[]; [key: string]: unknown } = {
    passed: false,
    build,
    viewport,
    checks: [],
    errors: [],
    realModelRequests: 0,
    boundary:
      'Real hidden Electron, IPC, journal, reload and account routing. Scripted CLI and synthetic accounts; no external service authentication is proven.'
  }
  let app: ElectronApplication | undefined
  let page: Page | undefined
  let processHandle
  let diagnostics = ''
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
    processHandle = app.process()
    tracker.observe()
    for (const stream of [processHandle.stdout, processHandle.stderr]) {
      stream?.on('data', (chunk) => {
        diagnostics = (diagnostics + chunk.toString()).slice(-20000)
      })
    }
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
    const initialSettings = await page.evaluate(() => window.api.settings.get())
    const createChat = (agent: 'codex' | 'claude' = 'codex') => createRoutingChat(runtime, agent)
    const untouched = await createChat()
    const tab = await createChat()
    await runtime.activate(tab)
    const modelValue = async () =>
      (
        await runtime.rpc<{ current: { model?: string } }>('agentSession.options', {
          sessionId: tab.sessionId
        })
      ).current.model
    const openModels = async () => {
      if (await page!.getByRole('dialog').count()) {
        await page!.keyboard.press('Escape')
      }
      await runtime.pane(tab).getByRole('button', { name: /^模型/ }).click()
      await expect(
        page!.getByRole('group', { name: 'API 供应商与订阅账号', exact: true })
      ).toBeVisible()
    }
    const closeMenu = async () => {
      if (await page!.getByRole('dialog').count()) {
        await page!.keyboard.press('Escape')
      }
    }
    const reports = () =>
      readdirSync(fixture.reports)
        .filter((file) => file.startsWith('codex-') && file.endsWith('.json'))
        .map((file) => JSON.parse(readFileSync(path.join(fixture.reports, file), 'utf8')))
        .filter((entry) => entry.sessionId === tab.sessionId)
    let messages = 0
    const send = async (expectedModel: string) => {
      await closeMenu()
      await runtime.editor(tab).fill(`Message ${messages + 1}: ${expectedModel}`)
      await runtime.pane(tab).getByRole('button', { name: '发送', exact: true }).click()
      messages += 1
      try {
        await expect
          .poll(
            async () =>
              messageHistory(await runtime.history(tab.sessionId)).filter(
                (item) => item.body.kind === 'message' && item.body.role === 'assistant'
              ).length,
            { timeout: 15000 }
          )
          .toBe(messages)
      } catch (error) {
        record.failureHistory = await runtime.history(tab.sessionId)
        record.reports = reports()
        throw error
      }
      await expect.poll(async () => (await runtime.selection(tab.sessionId)).canChange).toBe(true)
      const history = messageHistory(await runtime.history(tab.sessionId))
      assert.ok(JSON.stringify(history).includes(`Synthetic response: ${expectedModel}`))
      assert.equal(history.length, messages * 2, 'History must not duplicate on a provider fork')
      const latest = reports().find((entry) =>
        entry.turns?.some((turn) => turn.model === expectedModel)
      )
      assert.ok(latest, `CLI did not receive ${expectedModel}`)
      return latest
    }
    await send('lane-model')
    const firstHistory = messageHistory(await runtime.history(tab.sessionId))
    await runtime.editor(tab).fill('Keep this unsent draft during routing changes.')
    await openModels()
    await expect(page.getByRole('button', { name: /alpha@example.test/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /beta@example.test/ })).toBeVisible()
    await page.getByRole('button', { name: 'Fixture Codex API 01', exact: true }).click()
    await expect
      .poll(async () => (await runtime.selection(tab.sessionId)).route?.model)
      .toBe('lane-model')
    assert.equal((await runtime.tabs()).length, 2)
    assert.deepEqual(messageHistory(await runtime.history(tab.sessionId)), firstHistory)
    await expect(runtime.editor(tab)).toHaveText('Keep this unsent draft during routing changes.')
    const custom = 'vendor/model-not-listed'
    await page.getByRole('combobox').fill(custom)
    await expect(page.getByRole('option', { name: new RegExp(custom) })).toBeVisible()
    await runtime.shot('custom-model-and-subscriptions')
    await page.getByRole('option', { name: new RegExp(custom) }).click()
    await expect.poll(modelValue).toBe(custom)
    const api = await send(custom)
    assert.equal(api.apiCredential, true)
    assert.equal(api.ambientCredential, false)
    assert.equal(api.endpoint, 'https://fixture.invalid/v1')
    assert.ok(reports().some((entry) => entry.methods.includes('thread/fork')))
    record.checks.push(
      'Arbitrary model reaches API source; source selection keeps model, chat, draft and complete nonduplicated history'
    )
    await openModels()
    await page.getByRole('button', { name: 'Fixture Codex API 02', exact: true }).click()
    await expect
      .poll(async () => (await runtime.selection(tab.sessionId)).route?.providerId)
      .toBe(await routingProviderId(page, 'Fixture Codex API 02'))
    assert.equal(await modelValue(), custom)
    await page.getByRole('combobox').fill('vendor/second-api-model')
    await page.getByRole('option', { name: /使用模型 ID/ }).click()
    const secondApi = await send('vendor/second-api-model')
    assert.equal(secondApi.endpoint, 'https://second-fixture.invalid/v1')
    record.checks.push(
      'Switching between API providers changes the actual endpoint while retaining the selected model and conversation'
    )
    for (const [id, model] of [
      ['alpha', 'claude-sonnet-4-6'],
      ['beta', 'vendor/subscription-model'],
      ['alpha', 'vendor/return-subscription']
    ]) {
      await openModels()
      await page.getByRole('button', { name: new RegExp(`${id}@example.test`) }).click()
      await expect
        .poll(async () => (await runtime.selection(tab.sessionId)).route?.providerId)
        .toBe(`account:${id}`)
      await page.getByRole('combobox').fill(model)
      await page.locator(`[role="option"][data-value="${model}"]`).click()
      await expect.poll(modelValue).toBe(model)
      const used = await send(model)
      assert.equal(used.home, accountHomes[id])
      assert.equal(used.provider, 'openai')
      assert.equal(used.apiCredential, false)
      assert.equal(used.ambientCredential, false)
    }
    assert.equal((await runtime.selection(untouched.sessionId)).route, null)
    const settings = await page.evaluate(() => window.api.settings.get())
    assert.deepEqual(
      settings.activeCodexManagedAccountIdsByRuntime,
      initialSettings.activeCodexManagedAccountIdsByRuntime
    )
    assert.equal(settings.activeCodexManagedAccountId, initialSettings.activeCodexManagedAccountId)
    record.checks.push(
      'Subscription A/B/A uses the selected isolated home and cleans API credentials; other chat and global selection are unchanged'
    )
    await runtime.editor(tab).fill('Draft preserved after reload')
    const beforeReload = messageHistory(await runtime.history(tab.sessionId))
    await page.reload()
    await runtime.activate(tab)
    await expect(runtime.editor(tab)).toHaveText('Draft preserved after reload')
    assert.deepEqual(messageHistory(await runtime.history(tab.sessionId)), beforeReload)
    assert.equal((await runtime.selection(tab.sessionId)).route?.providerId, 'account:alpha')
    await openModels()
    await runtime.shot('subscription-selected')
    await page.getByRole('button', { name: /^(客户端当前配置)/ }).click()
    await expect.poll(async () => (await runtime.selection(tab.sessionId)).route).toBe(null)
    await page.getByRole('combobox').fill('native/custom-after-return')
    await page.getByRole('option', { name: /使用模型 ID/ }).click()
    await expect.poll(modelValue).toBe('native/custom-after-return')
    await send('native/custom-after-return')
    record.checks.push(
      'Switching back to client configuration and custom native model works; full history and unsent draft survive reload'
    )
    await openModels()
    await runtime.shot('free-model-picker')
    const claude = await createChat('claude')
    await verifyClaudeRouting(
      page,
      runtime,
      claude,
      fixture.reports,
      claudeHomes,
      record,
      closeMenu
    )
    assert.equal(readFileSync(fixture.databasePath).equals(originalDatabase), true)
    record.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
    assert.equal(record.hidden, true)
    assert.deepEqual(record.errors, [])
    record.reports = reports()
    record.passed = true
  } catch (error) {
    record.failure = error instanceof Error ? error.stack : String(error)
    record.cliReports = readdirSync(fixture.reports)
      .filter((file) => file.endsWith('.json'))
      .map((file) => ({
        file,
        data: JSON.parse(readFileSync(path.join(fixture.reports, file), 'utf8'))
      }))
    record.diagnostics = diagnostics
    if (page && !page.isClosed()) {
      await page.screenshot({ path: path.join(evidence, 'failure.png') })
      writeFileSync(
        path.join(evidence, 'failure-aria.txt'),
        await page.locator('body').ariaSnapshot()
      )
    }
    throw error
  } finally {
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: fixture.profile })
    }
    record.processCleanup = await tracker.cleanup(fixture.profile)
    record.processClosed =
      !processHandle || processHandle.exitCode !== null || processHandle.signalCode !== null
    rmSync(temporary, { recursive: true, force: true })
    record.temporaryRemoved = !existsSync(temporary)
    writeFileSync(path.join(evidence, 'result.json'), `${JSON.stringify(record, null, 2)}\n`)
    console.log('App verification:', record.passed ? 'passed' : 'failed')
  }
}
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
