import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { structuredAgentSessionCreateParams } from '../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-create'
import { structuredAgentSessionStatusPaneKey } from '../../../../src/shared/agent-session/view/structured-agent-session-tab'
import { getElectronIsolatedKeychainArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import { createPickerElectronFixture } from '../2026-11-28-model-picker-repair/picker-electron-fixture'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes'
import { desktopFailureDiagnostics } from '../2026-12-02-workspace-phosphor-icons/desktop-failure-diagnostics.mts'

const executable = path.resolve(process.argv[2])
const evidence = import.meta.dirname
const temporary = mkdtempSync('/private/tmp/dravion-code-theme-question-')
const preparation = path.join(temporary, 'Fixture Preparation.app')
mkdirSync(path.join(preparation, 'Contents/MacOS'), { recursive: true })
symlinkSync(executable, path.join(preparation, 'Contents/MacOS/Dravion'))
const fixture = createPickerElectronFixture(process.cwd(), preparation, temporary)
const tracker = createOwnedProcessTracker(temporary)
const keepAlive = setInterval(() => {}, 1000)
const seedPath = path.join(fixture.profile, 'orca-data.json')
const seed = JSON.parse(readFileSync(seedPath, 'utf8').replaceAll('ORCA_', 'TAVRO_'))
seed.settings.theme = 'system'
writeFileSync(path.join(fixture.profile, 'tavro-data.json'), JSON.stringify(seed))
rmSync(seedPath)
for (const command of Object.values(seed.settings.agentCmdOverrides) as string[]) {
  writeFileSync(command, readFileSync(command, 'utf8').replaceAll('ORCA_', 'TAVRO_'))
}
const cliPath = path.join(temporary, 'codex-scripted-cli.mjs')
const question = '卡顿主要发生在哪一步？我正在检查提交后的处理链路，也会验证输入时的反馈。'
const original = readFileSync(cliPath, 'utf8')
assert.ok(original.includes("availableDecisions: ['accept', 'decline', 'cancel']"))
writeFileSync(
  cliPath,
  original
    .replace(
      "method: 'item/commandExecution/requestApproval'",
      "method: 'item/tool/requestUserInput'"
    )
    .replace(
      "availableDecisions: ['accept', 'decline', 'cancel']",
      `questions: ${JSON.stringify([
        { id: 'client', question: '你在哪个客户端看到错误？', options: [] },
        {
          id: 'error',
          question,
          options: [
            { label: '点击提交后等几秒才继续' },
            { label: '输入文字或点选方案时就卡顿' },
            { label: '两种情况都有' },
            { label: '其他', isOther: true }
          ]
        }
      ])}`
    )
    .replace(
      'report.approvalResponses.push(await answered)',
      "report.approvalResponses.push(await answered)\n  endTurn('completed')"
    )
)

async function rpc<T>(page: Page, method: string, params?: unknown): Promise<T> {
  const response = await page.evaluate(
    ({ method, params }) => window.api.runtime.call({ method, params }),
    { method, params }
  )
  assert.ok(response.ok, `${method} ${JSON.stringify(response)}`)
  return response.result as T
}

let app: ElectronApplication | undefined
let page: Page | undefined
const result: Record<string, unknown> = {
  passed: false,
  syntheticProfile: true,
  syntheticProvider: true
}
const pageErrors: string[] = []
const failedRequests: string[] = []
let processOutput = ''
try {
  app = await _electron.launch({
    executablePath: executable,
    args: [
      ...getElectronIsolatedKeychainArgs(),
      '-ApplePersistenceIgnoreState',
      'YES',
      '--disable-background-networking',
      '--proxy-server=127.0.0.1:9',
      '--proxy-bypass-list=localhost;127.0.0.1;[::1]',
      `--user-data-dir=${fixture.profile}`
    ],
    env: {
      ...fixture.env,
      TAVRO_USER_DATA_PATH: fixture.profile,
      TAVRO_AGENT_CACHE_DIR: path.join(fixture.profile, 'agent-cache'),
      TAVRO_BACKGROUND_LAUNCH: '1',
      TAVRO_E2E_HEADLESS: '1',
      HTTP_PROXY: 'http://127.0.0.1:9',
      HTTPS_PROXY: 'http://127.0.0.1:9',
      NO_PROXY: 'localhost,127.0.0.1,::1',
      NODE_USE_ENV_PROXY: '1'
    },
    timeout: 45000
  })
  for (const stream of [app.process().stdout, app.process().stderr]) {
    stream?.on('data', (chunk: Buffer) => {
      processOutput = (processOutput + chunk.toString()).slice(-12000)
    })
  }
  page = await app.firstWindow()
  page.setDefaultTimeout(15000)
  page.on('pageerror', (error) => pageErrors.push(String(error)))
  page.on('requestfailed', (request) => failedRequests.push(request.url()))
  const identity = await app.evaluate(({ app, BrowserWindow }) => ({
    version: app.getVersion(),
    profile: app.getPath('userData'),
    home: app.getPath('home'),
    packaged: app.isPackaged,
    backgroundOnly: BrowserWindow.getAllWindows().every((window) => !window.isVisible())
  }))
  assert.ok(identity.packaged && identity.backgroundOnly)
  assert.equal(realpathSync(identity.profile), fixture.profile)
  assert.equal(realpathSync(identity.home), fixture.isolation.isolatedHome)
  Object.assign(result, identity)
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.waitForFunction(() => Boolean(window.api?.runtime))
  const project = path.join(temporary, '输入排版验证')
  mkdirSync(project)
  await expect(page.getByRole('button', { name: '添加项目', exact: true }).first()).toBeVisible()
  await rpc(page, 'repo.add', { path: project, kind: 'folder' })
  const header = page.locator('[data-repo-header-id]').filter({ hasText: '输入排版验证' }).first()
  await expect(header).toBeVisible()
  if ((await header.getAttribute('aria-expanded')) === 'false') {
    await header.click()
  }
  const { worktrees } = await rpc<{ worktrees: { id: string; path: string }[] }>(
    page,
    'worktree.list',
    {}
  )
  const worktree = worktrees.find((entry) => entry.path === project)
  assert.ok(worktree)
  const sessionId = randomUUID()
  const created = await rpc<{ ok: boolean }>(
    page,
    'agentSession.create',
    structuredAgentSessionCreateParams({
      sessionId,
      worktree: worktree.id,
      agent: 'codex',
      randomUuid: randomUUID
    })
  )
  assert.ok(created.ok)
  await page
    .locator(`[data-workspace-agent-row="${structuredAgentSessionStatusPaneKey(sessionId)}"]`)
    .first()
    .click()
  await page.locator('[data-workspace-board-trigger]').click()
  await page.keyboard.press('Escape')
  const editor = page.locator('[data-native-chat-prompt-editor="true"]').filter({ visible: true })
  await expect(editor).toBeVisible()
  await editor.fill('请显示输入排版验证问题。')
  await editor.press('Enter')
  const card = page.locator('[data-native-chat-question-card]').filter({ visible: true })
  await expect(card).toBeVisible()
  const field = card.locator('textarea')
  await field.fill('桌面客户端')
  await field.press('Enter')
  await expect(card).toContainText(question)
  const captures = []
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme })
    await expect
      .poll(() => page!.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(theme === 'dark')
    for (const width of [1280, 800]) {
      await page.setViewportSize({ width, height: 800 })
      await field.focus()
      await card.locator('button[aria-pressed]').first().hover()
      await expect(
        card.locator('button[aria-pressed]').first().locator('.lucide-arrow-right')
      ).toHaveCSS('opacity', '1')
      const metrics = await field.evaluate((element) => {
        const box = element.getBoundingClientRect()
        const marker = element.parentElement!.querySelector(':scope > svg')!.getBoundingClientRect()
        const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight)
        return {
          height: box.height,
          lineHeight,
          offset: box.top + lineHeight / 2 - marker.top - marker.height / 2
        }
      })
      assert.ok(Math.abs(metrics.offset) < 0.5)
      assert.ok(Math.abs(metrics.height - metrics.lineHeight) < 0.5)
      await card.screenshot({
        path: path.join(evidence, `desktop-card-${theme}-${width}.png`),
        animations: 'disabled'
      })
      captures.push({ theme, viewport: { width, height: 800 }, ...metrics })
    }
  }
  result.captures = captures
  await field.fill('输入和提交时都卡顿')
  await card.locator('button[aria-pressed]').nth(2).click()
  await card.getByRole('button', { name: '发送', exact: true }).click()
  const reports = () =>
    readdirSync(fixture.reports)
      .filter((file) => file.endsWith('.json'))
      .map((file) => JSON.parse(readFileSync(path.join(fixture.reports, file), 'utf8')))
  await expect
    .poll(() => reports().flatMap((entry) => entry.approvalResponses ?? []).length)
    .toBe(1)
  const responses = reports().flatMap((entry) => entry.approvalResponses ?? [])
  assert.deepEqual(responses[0].answers, {
    client: { answers: ['桌面客户端'] },
    error: { answers: ['两种情况都有\n\n输入和提交时都卡顿'] }
  })
  result.providerAnswers = responses
  assert.deepEqual(pageErrors, [])
  assert.deepEqual(failedRequests, [])
  assert.ok(
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
  )
  result.passed = true
} catch (error) {
  result.error = String(error)
  result.processOutput = processOutput
  Object.assign(result, await desktopFailureDiagnostics(app, page))
  throw error
} finally {
  try {
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: fixture.profile })
    }
    const cleanup = await tracker.cleanup(fixture.profile)
    result.remainingTestProcesses = cleanup.remaining.length
    result.pageErrors = pageErrors
    result.failedRequests = failedRequests
    writeFileSync(path.join(evidence, 'desktop.json'), `${JSON.stringify(result, null, 2)}\n`)
    console.log(JSON.stringify(result))
  } finally {
    clearInterval(keepAlive)
    rmSync(temporary, { recursive: true, force: true })
  }
}
