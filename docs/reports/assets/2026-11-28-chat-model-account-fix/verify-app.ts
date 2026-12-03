import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import type { ChildProcess } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { createPickerElectronFixture } from '../2026-11-28-model-picker-repair/picker-electron-fixture'
import { messageHistory, readPickerProviderReports } from '../2026-11-28-model-picker-repair/picker-electron-runtime'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes'
import { assertElectronResolvedIsolatedHome } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { getElectronIsolatedKeychainArgs, getOrcaElectronLaunchArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import { createStructuredAgentSessionOperationId, structuredAgentSessionCreateFingerprint, structuredAgentSessionPayloadFingerprint } from '../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation'

const root = process.cwd()
const build = path.resolve(process.argv[2] ?? 'out')
const evidence = path.resolve(process.argv[3] ?? 'docs/reports/assets/2026-11-28-chat-model-account-fix/app')
const keepAlive = setInterval(() => {}, 1000)
const VIEWPORT = { width: 1440, height: 900 }

async function main() {
  mkdirSync(evidence, { recursive: true })
  const temporary = mkdtempSync('/private/tmp/dravion-code-theme-account-')
  const fixture = createPickerElectronFixture(root, build, temporary)
  const tracker = createOwnedProcessTracker(temporary)
  const seedPath = path.join(fixture.profile, 'orca-data.json')
  const seed = JSON.parse(readFileSync(seedPath, 'utf8'))
  seed.settings.nativeChatAutoName = false
  seed.settings.pluginSystemEnabled = false
  seed.settings.theme = 'light'
  writeFileSync(seedPath, JSON.stringify(seed))
  const payload = Buffer.from(JSON.stringify({ email: 'review@example.test', 'https://api.openai.com/auth': { chatgpt_account_id: 'synthetic-account' } })).toString('base64url')
  writeFileSync(path.join(fixture.isolation.isolatedHome, '.codex/auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { id_token: `fixture.${payload}.fixture`, access_token: 'fixture-only-not-a-real-token', account_id: 'synthetic-account' } }))
  const cli = path.join(temporary, 'codex-scripted-cli.mjs')
  const script = readFileSync(cli, 'utf8')
  assert.ok(script.includes("case 'model/list':"))
  writeFileSync(cli, script.replace("isDefault: true,\n            supportedReasoningEfforts: []", "isDefault: true,\n            supportedReasoningEfforts: []\n          },\n          {\n            model: 'review-model',\n            displayName: 'Review model',\n            isDefault: false,\n            supportedReasoningEfforts: []"))
  const record: Record<string, unknown> & { checks: string[]; errors: string[] } = {
    passed: false, build, viewport: VIEWPORT, checks: [], errors: [], realModelRequests: 0,
    boundary: 'Real hidden Electron, IPC, session journal and persistence; synthetic account and scripted CLI only.'
  }
  let app: ElectronApplication | undefined
  let processHandle: ChildProcess | undefined
  let page: Page | undefined
  try {
    app = await _electron.launch({
      ...(fixture.packaged ? { executablePath: path.join(build, 'Contents/MacOS/Dravion') } : {}),
      args: [...(fixture.packaged ? [...getElectronIsolatedKeychainArgs(), '-ApplePersistenceIgnoreState', 'YES'] : getOrcaElectronLaunchArgs(path.join(fixture.application, 'out/main/index.js'), false)), `--user-data-dir=${fixture.profile}`],
      env: { ...fixture.env, ORCA_BACKGROUND_LAUNCH: '1', ORCA_E2E_HEADLESS: '1', NODE_ENV: 'development' },
      timeout: 45000
    })
    processHandle = app.process()
    tracker.observe()
    assertElectronResolvedIsolatedHome(await app.evaluate(({ app }) => app.getPath('home')), fixture.isolation)
    record.identity = await app.evaluate(({ app }) => ({ name: app.getName(), version: app.getVersion(), packaged: app.isPackaged }))
    await app.evaluate('globalThis.__name = (value) => value')
    page = await app.firstWindow({ timeout: 30000 })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (error) => record.errors.push(error.message))
    await page.setViewportSize(VIEWPORT)
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    const runtime = await createCodeThemeRuntime(page, temporary, evidence)
    const sessionId = randomUUID()
    const created = await runtime.rpc<{ ok: boolean; value: { fence: number } }>('agentSession.create', {
      worktree: runtime.workspace, agent: 'codex',
      envelope: { sessionId, expectedRuntimeFence: null, clientOperationId: createStructuredAgentSessionOperationId(randomUUID), payloadFingerprint: structuredAgentSessionCreateFingerprint({ sessionId, worktree: runtime.workspace, agent: 'codex' }) }
    })
    assert.ok(created.ok)
    await expect.poll(async () => (await runtime.tabs()).some((tab) => tab.sessionId === sessionId)).toBe(true)
    const tab = (await runtime.tabs()).find((tab) => tab.sessionId === sessionId)!
    await runtime.activate(tab)
    const native = () => page!.getByRole('button', { name: /^客户端当前配置/ })
    const model = (id: string) => page!.locator(`[role="option"][data-value="${id}"]`)
    const currentModel = async () => (await runtime.rpc<{ current: { model?: string } }>('agentSession.options', { sessionId })).current.model
    await runtime.openModels(tab)
    await expect(native()).toContainText('review@example.test')
    await expect(model('review-model')).toBeVisible({ timeout: 30000 })
    await model('review-model').click()
    await expect.poll(currentModel).toBe('review-model')
    assert.equal((await runtime.selection(sessionId)).route, null)
    await page.keyboard.press('Escape')
    await page.reload()
    await runtime.activate(tab)
    await expect.poll(currentModel).toBe('review-model')
    record.checks.push('Native model persists across renderer reload without creating a CCS route')
    await runtime.editor(tab).fill('Synthetic account and model review. No network request.')
    await runtime.pane(tab).getByRole('button', { name: '发送', exact: true }).click()
    await expect.poll(async () => {
      const history = await runtime.history(sessionId)
      return history.working && JSON.stringify(messageHistory(history)).includes('Guest codex reply.')
    }, { timeout: 45000 }).toBe(true)
    const runningHistory = await runtime.history(sessionId)
    const originalMessages = messageHistory(runningHistory)
    const approval = runningHistory.items.find((item) => item.body.kind === 'approval')!
    assert.ok(approval)
    const mutate = async (method: string, fingerprintMethod: string, fields: Record<string, unknown>) => runtime.rpc<{ ok: boolean }>(method, { ...fields, envelope: { sessionId, expectedRuntimeFence: runningHistory.fence ?? created.value.fence, clientOperationId: createStructuredAgentSessionOperationId(randomUUID), payloadFingerprint: structuredAgentSessionPayloadFingerprint({ sessionId, method: fingerprintMethod, fields }) } })
    assert.ok((await mutate('agentSession.respondToApproval', 'agentSession.respondTo:approval', { itemId: approval.itemId, expectedRevision: approval.revision, optionId: 'accept' })).ok)
    await expect(runtime.editor(tab)).toBeVisible()
    const running = await runtime.selection(sessionId)
    assert.equal(running.canChange, false)
    assert.equal(running.reasonCode, 'busy')
    assert.equal(running.nativeAccount?.email, 'review@example.test')
    assert.equal(running.nativeAccount?.source, 'running')
    const beforeReports = readPickerProviderReports(fixture.reports).filter((report) => report.sessionId === sessionId)
    await runtime.openModels(tab)
    await expect(native()).toContainText('review@example.test')
    await expect(model('lane-model')).not.toHaveAttribute('aria-disabled', 'true')
    await model('lane-model').click()
    await expect.poll(currentModel).toBe('lane-model')
    assert.equal((await runtime.history(sessionId)).working, true)
    assert.deepEqual(readPickerProviderReports(fixture.reports).filter((report) => report.sessionId === sessionId).map((report) => report.file), beforeReports.map((report) => report.file))
    assert.equal((await runtime.selection(sessionId)).route, null)
    record.checks.push('Busy native model can change; current child and running turn are preserved; account matches running home')
    await runtime.openModels(tab)
    await runtime.shot('busy-native-model-account')
    const source = await page.evaluate(async (id) => {
      const providers = await window.api.ccSwitch!.list('codex')
      const provider = providers.find((entry) => entry.name === 'Fixture Codex API 01')!
      try {
        await window.api.ccSwitch!.select({ sessionId: id, route: { app: 'codex', providerId: provider.id, model: provider.models[0].id } })
        return { rejected: false }
      } catch (error) {
        return { rejected: true, reason: String(error) }
      }
    }, sessionId)
    assert.equal(source.rejected, true)
    assert.match(source.reason!, /current work and queued messages/)
    record.checks.push('Backend still rejects a provider change during current work')
    await page.getByRole('button', { name: 'Fixture Codex API 01', exact: true }).click()
    await expect(model('fixture-model')).toHaveAttribute('aria-disabled', 'true')
    assert.ok((await mutate('agentSession.cancel', 'agentSession.cancel', {})).ok)
    await expect.poll(async () => (await runtime.selection(sessionId)).canChange).toBe(true)
    await expect.poll(async () => (await runtime.history(sessionId)).working).toBe(false)
    await expect(model('fixture-model')).not.toHaveAttribute('aria-disabled', 'true')
    await expect(page.getByText('此选择将在当前项目中新建会话，原会话和草稿会保留。')).toBeVisible()
    record.checks.push('Open menu unlocks after Stop without closing or reopening; saved source uses a new chat')
    await page.keyboard.press('Escape')
    const draft = 'Keep this original draft after switching models.'
    await runtime.editor(tab).fill(draft)
    await page.reload()
    await runtime.activate(tab)
    await expect(runtime.editor(tab)).toHaveText(draft)
    assert.deepEqual(messageHistory(await runtime.history(sessionId)), originalMessages)
    assert.equal(await currentModel(), 'lane-model')
    await runtime.openModels(tab)
    await expect(native()).toContainText('review@example.test')
    await runtime.shot('idle-native-model-account')
    await page.keyboard.press('Escape')
    const metrics = await runtime.pane(tab).evaluate((pane) => {
      const root = pane.querySelector('[data-native-chat-root]')!
      const editor = pane.querySelector('[data-native-chat-prompt-editor]')!
      const prose = pane.querySelector('.native-chat-markdown p')!
      return { body: getComputedStyle(prose).fontSize, editor: getComputedStyle(editor).fontSize, code: getComputedStyle(root).getPropertyValue('--chat-code-font-size'), lineHeight: getComputedStyle(prose).lineHeight }
    })
    assert.equal(metrics.body, '15px')
    assert.equal(metrics.editor, '15px')
    assert.equal(metrics.code.trim(), '13px')
    record.typography = metrics
    await runtime.shot('chat-readable-default')
    record.checks.push('Stop releases provider lock; model, original messages and unsent draft survive reload; rendered body/editor 15px and code 13px')
    await page.evaluate(() => window.api.settings.set({ nativeChatAppearance: { fontSize: 13, codeFontSize: 12 } }))
    await page.reload()
    await runtime.activate(tab)
    await expect(runtime.pane(tab).locator('.native-chat-markdown p').first()).toHaveCSS('font-size', '13px')
    await expect(runtime.editor(tab)).toHaveCSS('font-size', '13px')
    await page.evaluate(() => window.api.settings.set({ nativeChatAppearance: {} }))
    await page.reload()
    await runtime.activate(tab)
    await expect(runtime.pane(tab).locator('.native-chat-markdown p').first()).toHaveCSS('font-size', '15px')
    record.checks.push('Explicit 13px user setting survives reload; resetting restores 15px default')
    await runtime.openModels(tab)
    await page.getByRole('button', { name: '选择账号…', exact: true }).click()
    await expect(page.locator('[data-settings-section="accounts-codex"], #accounts-codex').first()).toBeVisible()
    await runtime.shot('native-account-settings')
    record.checks.push('Choose account opens existing local Codex account settings')
    record.hidden = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().every((window) => !window.isVisible()))
    assert.equal(record.hidden, true)
    assert.deepEqual(record.errors, [])
    record.passed = true
  } catch (error) {
    record.failure = error instanceof Error ? error.stack : String(error)
    if (page && !page.isClosed()) {
      await page.screenshot({ path: path.join(evidence, 'failure.png') })
      writeFileSync(path.join(evidence, 'failure-aria.txt'), await page.locator('body').ariaSnapshot())
    }
    throw error
  } finally {
    if (app) await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: fixture.profile })
    record.processCleanup = await tracker.cleanup(fixture.profile)
    record.processClosed = !processHandle || processHandle.exitCode !== null || processHandle.signalCode !== null
    if (existsSync(fixture.reports)) record.providerReports = readPickerProviderReports(fixture.reports)
    rmSync(temporary, { recursive: true, force: true })
    record.temporaryRemoved = !existsSync(temporary)
    writeFileSync(path.join(evidence, 'result.json'), `${JSON.stringify(record, null, 2)}\n`)
    console.log(JSON.stringify({ passed: record.passed, checks: record.checks, failure: record.failure, processClosed: record.processClosed, temporaryRemoved: record.temporaryRemoved, evidence }))
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1 }).finally(() => clearInterval(keepAlive))
