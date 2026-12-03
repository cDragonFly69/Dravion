import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { _electron, expect } from '@stablyai/playwright-test'
import { createProjectContextFixture } from './project-context-fixture'
import { createPickerRuntime } from '../2026-11-28-model-picker-repair/picker-electron-runtime'
import {
  getOrcaElectronLaunchArgs,
  getElectronIsolatedKeychainArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import { assertElectronResolvedIsolatedHome } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import {
  createStructuredAgentSessionOperationId,
  structuredAgentSessionCreateFingerprint
} from '../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation'
import type { ProjectContextSnapshot } from '../../../../src/shared/project-context/project-context-contract'
import { structuredAgentSessionTabId } from '../../../../src/shared/agent-session/view/structured-agent-session-projection'

async function main() {
  const root = process.cwd()
  const build = path.resolve(process.argv[2] ?? 'out')
  const evidence = path.resolve('docs/reports/assets/2026-11-29-project-context')
  const prefix = build.endsWith('.app') ? 'packaged-' : ''
  const temporary = mkdtempSync('/private/tmp/dravion-project-context-')
  const fixture = createProjectContextFixture(root, build, temporary)
  const record: Record<string, unknown> = {
    passed: false,
    build,
    viewport: { width: 1440, height: 960 },
    realModelRequests: 0,
    boundary:
      'Real hidden Electron, IPC, structured Claude/Codex adapters, journals and persistence; scripted provider processes. Does not establish live provider availability or model comprehension.'
  }
  const errors: string[] = []
  let processOutput = ''
  let inspectRuntime: (() => Promise<unknown>) | undefined
  let app: Awaited<ReturnType<typeof _electron.launch>> | undefined
  let page: Awaited<ReturnType<NonNullable<typeof app>['firstWindow']>> | undefined
  const keepAlive = setInterval(() => {}, 1000)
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
    for (const stream of [app.process().stdout, app.process().stderr])
      stream?.on('data', (chunk) => {
        processOutput = (processOutput + chunk.toString()).slice(-60000)
      })
    assertElectronResolvedIsolatedHome(
      await app.evaluate(({ app }) => app.getPath('home')),
      fixture.isolation
    )
    await app.evaluate('globalThis.__name = (value) => value')
    page = await app.firstWindow({ timeout: 30000 })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize({ width: 1440, height: 960 })
    assert.equal(
      await app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().every((window) => !window.isVisible())
      ),
      true
    )
    const runtime = await createPickerRuntime(page, temporary, evidence)
    inspectRuntime = async () =>
      Promise.all(
        (await runtime.tabs()).map(async (tab) => ({
          sessionId: tab.sessionId,
          history: await runtime.history(tab.sessionId)
        }))
      )
    const { repos } = await runtime.rpc<{ repos: { id: string; path: string }[] }>('repo.list', {})
    const repoId = repos.find(
      (repo) => repo.path === path.join(temporary, 'picker-fixture-project')
    )!.id
    const target = { repoId, at: 'local' }
    const snapshot = () => runtime.rpc<ProjectContextSnapshot>('projectContext.list', target)
    assert.equal((await snapshot()).enabled, true)
    const makeChat = async (agent: 'claude' | 'codex') => {
      const sessionId = randomUUID()
      const input = { sessionId, worktree: runtime.workspace, agent }
      const response = await runtime.rpc<{ ok: boolean }>('agentSession.create', {
        worktree: runtime.workspace,
        agent,
        envelope: {
          sessionId,
          expectedRuntimeFence: null,
          clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
          payloadFingerprint: structuredAgentSessionCreateFingerprint(input)
        }
      })
      assert.equal(response.ok, true)
      await expect
        .poll(async () => (await runtime.tabs()).some((tab) => tab.sessionId === sessionId))
        .toBe(true)
      const tab = {
        ...(await runtime.tabs()).find((tab) => tab.sessionId === sessionId)!,
        id: structuredAgentSessionTabId(sessionId)
      }
      await runtime.activate(tab)
      return tab
    }
    const send = async (tab, text: string) => {
      await runtime.activate(tab)
      await runtime.editor(tab).fill(text)
      await runtime.pane(tab).getByRole('button', { name: '发送', exact: true }).click()
    }
    const claude = await makeChat('claude')
    await send(claude, '接口必须支持分页。\nCodex 负责实现接口，Claude 负责审查。')
    await expect
      .poll(async () => (await snapshot()).entries.some((entry) => entry.kind === 'hypothesis'), {
        timeout: 45000
      })
      .toBe(true)
    const initial = await snapshot()
    const requirement = initial.entries.find((entry) => entry.summary === '接口必须支持分页。')!
    assert.equal(requirement.status, 'confirmed')
    assert.equal(initial.entries.find((entry) => entry.kind === 'hypothesis')?.status, 'pending')
    const codex = await makeChat('codex')
    const reports = () =>
      readdirSync(fixture.reports)
        .filter((name) => name.startsWith(`codex-${codex.sessionId}-`))
        .map((name) => JSON.parse(readFileSync(path.join(fixture.reports, name), 'utf8')))
    const inputs = () => reports().flatMap((report) => report.turnInputs ?? [])
    await send(codex, '开始实现接口。')
    await expect.poll(() => inputs().length, { timeout: 45000 }).toBe(1)
    assert.ok(JSON.stringify(inputs()[0]).includes('接口必须支持分页。'))
    await expect
      .poll(async () =>
        (await snapshot()).entries
          .find((entry) => entry.id === requirement.id)
          ?.receipts.some((receipt) => receipt.sessionId === codex.sessionId)
      )
      .toBe(true)
    await expect.poll(async () => (await runtime.history(codex.sessionId)).working).toBe(false)
    const source = await runtime.rpc<{ item: unknown }>('projectContext.source', {
      ...target,
      entryId: requirement.id
    })
    assert.ok(JSON.stringify(source.item).includes('接口必须支持分页。'))
    record.delivery = {
      requirement: requirement.summary,
      source: 'claude',
      recipient: 'codex',
      receipt: true,
      pendingHypothesis: true,
      sourceOnDemand: true
    }
    const openPanel = async () => {
      await page!.getByText('picker-fixture-project', { exact: true }).first().hover()
      await page!
        .getByRole('button', { name: 'picker-fixture-project 的项目操作', exact: true })
        .click()
      await page!.getByRole('menuitem', { name: '项目上下文', exact: true }).click()
      await expect(page!.getByRole('heading', { name: '项目上下文', exact: true })).toBeVisible()
      await page!.getByRole('combobox', { name: '分类', exact: true }).click()
      await page!.getByRole('option', { name: '需求', exact: true }).click()
      await page!.getByRole('heading', { name: '项目上下文', exact: true }).hover()
      await expect(page!.getByText('工作区板已移到底部栏', { exact: true })).toBeHidden({
        timeout: 20000
      })
    }
    await openPanel()
    const card = page
      .locator('article')
      .filter({ has: page.getByText('接口必须支持分页。', { exact: true }) })
    await expect(card).toBeVisible()
    await card.getByRole('button', { name: '查看原文', exact: true }).click()
    await expect(card.locator('pre').first()).toContainText('接口必须支持分页。')
    const bounds = await card.getByRole('button', { name: '排除', exact: true }).boundingBox()
    assert.ok(bounds && bounds.height >= 40 && bounds.width >= 40)
    await page.screenshot({
      path: path.join(evidence, `${prefix}context-dark.png`),
      animations: 'disabled'
    })
    await card.getByRole('button', { name: '排除', exact: true }).click()
    await expect
      .poll(
        async () =>
          (await snapshot()).entries.find((entry) => entry.id === requirement.id)?.excluded
      )
      .toBe(true)
    await page.getByRole('button', { name: '关闭项目上下文', exact: true }).click()
    await send(codex, '继续实现。')
    await expect.poll(() => inputs().length).toBe(2)
    assert.equal(JSON.stringify(inputs()[1]).includes('接口必须支持分页。'), false)
    await expect.poll(async () => (await runtime.history(codex.sessionId)).working).toBe(false)
    await page.reload()
    assert.equal(
      (await snapshot()).entries.find((entry) => entry.id === requirement.id)?.excluded,
      true
    )
    await openPanel()
    await page.evaluate(() => window.api.settings.set({ theme: 'light' }))
    await page.reload()
    await page.waitForFunction(() => !document.documentElement.classList.contains('dark'))
    await openPanel()
    await page.screenshot({
      path: path.join(evidence, `${prefix}context-light.png`),
      animations: 'disabled'
    })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('heading', { name: '项目上下文', exact: true }).hover()
    await page.screenshot({
      path: path.join(evidence, `${prefix}context-narrow.png`),
      animations: 'disabled'
    })
    const sheet = await page.locator('[data-slot="sheet-content"]').boundingBox()
    assert.ok(sheet && sheet.x >= -1 && sheet.x + sheet.width <= 391)
    record.exclusion = { removedFromNextSend: true, survivesReload: true }
    record.layout = { themes: ['dark', 'light'], narrowWidth: 390, actionsMinHeight: bounds.height }
    record.hiddenAtEnd = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
    assert.equal(record.hiddenAtEnd, true)
    assert.deepEqual(errors, [])
    record.finalSnapshot = await snapshot()
    record.passed = true
  } catch (error) {
    record.failure = error instanceof Error ? error.stack : String(error)
    record.processOutput = processOutput
    record.providerReports = readdirSync(fixture.reports).map((name) => {
      const value = JSON.parse(readFileSync(path.join(fixture.reports, name), 'utf8'))
      return {
        name,
        methods: value.methods,
        turnInputs: value.turnInputs,
        userMessages: value.userMessages,
        controlRequests: value.controlRequests
      }
    })
    record.histories = await inspectRuntime?.().catch((error) => String(error))
    if (page && !page.isClosed()) {
      await page.screenshot({ path: path.join(evidence, `${prefix}failure.png`) }).catch(() => {})
      record.visibleText = await page
        .locator('body')
        .innerText()
        .catch(() => '')
      record.tabAttributes = await page
        .locator('[data-tab-id], [data-structured-agent-session-overlay-tab-id]')
        .evaluateAll((elements) =>
          elements.map((element) => ({
            attributes: [...element.attributes]
              .filter((attribute) => attribute.name.startsWith('data-'))
              .map((attribute) => [attribute.name, attribute.value])
          }))
        )
        .catch(() => [])
    }
    process.exitCode = 1
  } finally {
    if (app)
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: fixture.profile }).catch(
        (error) => {
          record.closeError = String(error)
          record.passed = false
          process.exitCode = 1
        }
      )
    rmSync(temporary, { recursive: true, force: true })
    clearInterval(keepAlive)
    record.pageErrors = errors
    record.testProfileRemoved = true
    writeFileSync(
      path.join(evidence, `${prefix}app-result.json`),
      JSON.stringify(record, null, 2) + '\n'
    )
    console.log(
      JSON.stringify({
        passed: record.passed,
        failure: record.failure,
        closeError: record.closeError
      })
    )
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
