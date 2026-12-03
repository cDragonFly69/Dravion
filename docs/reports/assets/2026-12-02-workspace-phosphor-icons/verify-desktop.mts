import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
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
import { desktopFailureDiagnostics } from './desktop-failure-diagnostics.mts'

const executable = path.resolve(process.argv[2])
const evidence = process.argv[3] ? path.resolve(process.argv[3]) : import.meta.dirname
const checkTabClearance = process.argv.includes('--tab-clearance')
const temporary = mkdtempSync('/private/tmp/dravion-code-theme-phosphor-')
const preparation = path.join(temporary, 'Fixture Preparation.app')
mkdirSync(path.join(preparation, 'Contents/MacOS'), { recursive: true })
symlinkSync(executable, path.join(preparation, 'Contents/MacOS/Dravion'))
const fixture = createPickerElectronFixture(process.cwd(), preparation, temporary)
const tracker = createOwnedProcessTracker(temporary)
const viewport = { width: 1280, height: 800 }
const keepAlive = setInterval(() => {}, 1000)
const oldSeedPath = path.join(fixture.profile, 'orca-data.json')
const seed = JSON.parse(readFileSync(oldSeedPath, 'utf8'))
seed.settings.theme = 'system'
if (checkTabClearance) {
  seed.settings.experimentalAgentDashboardPopout = true
  seed.settings.experimentalAgentDashboardMode = 'in-window'
}
writeFileSync(path.join(fixture.profile, 'tavro-data.json'), JSON.stringify(seed))
rmSync(oldSeedPath)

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
const result: Record<string, unknown> = { passed: false, viewport, syntheticProfile: true }
const pageErrors: string[] = []
const failedRequests: { url: string; error: string | undefined }[] = []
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
  page.on('pageerror', (error) => pageErrors.push(String(error)))
  page.on('requestfailed', (request) =>
    failedRequests.push({ url: request.url(), error: request.failure()?.errorText })
  )
  page.on('console', (message) => {
    if (message.type() === 'error') {
      pageErrors.push(message.text())
    }
  })
  page.setDefaultTimeout(15000)
  await page.setViewportSize(viewport)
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
  result.version = identity.version
  result.backgroundOnly = identity.backgroundOnly
  await page.waitForFunction(() => !!window.api?.runtime)
  const board = page.locator('[data-workspace-board-trigger]')
  const reveal = page.getByRole('button', { name: /^显示当前项/ })
  await expect(board).toBeVisible()
  await expect(reveal).toHaveAttribute('aria-disabled', 'true')
  await reveal.click({ force: true })
  await expect(reveal).toHaveAttribute('aria-disabled', 'true')
  result.unavailableRevealRetained = true

  const project = path.join(temporary, '图标验证')
  mkdirSync(project)
  execFileSync('git', ['init', '--quiet', '-b', 'main', project], { env: fixture.env })
  execFileSync(
    'git',
    [
      '-C',
      project,
      '-c',
      'user.email=fixture@example.invalid',
      '-c',
      'user.name=Fixture',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'core.hooksPath=/dev/null',
      'commit',
      '--allow-empty',
      '--quiet',
      '-m',
      'Fixture'
    ],
    { env: fixture.env }
  )
  await rpc(page, 'repo.add', { path: project, kind: 'git' })
  const { worktrees } = await rpc<{ worktrees: { id: string; path: string }[] }>(
    page,
    'worktree.list',
    {}
  )
  const worktree = worktrees.find((item) => item.path === project)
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
  const header = page.locator('[data-repo-header-id]').filter({ hasText: '图标验证' }).first()
  await expect(header).toBeVisible()
  if ((await header.getAttribute('aria-expanded')) === 'false') {
    await header.click()
  }
  const row = page
    .locator(`[data-workspace-agent-row="${structuredAgentSessionStatusPaneKey(sessionId)}"]`)
    .first()
  await expect(row).toBeVisible()
  await row.click()
  await expect(reveal).not.toHaveAttribute('aria-disabled', 'true')
  await header.click()
  await expect(header).toHaveAttribute('aria-expanded', 'false')
  await reveal.click()
  await expect(header).toHaveAttribute('aria-expanded', 'true')
  await expect(row).toBeVisible()
  result.revealExpandedCurrentWorkspace = true

  await board.click()
  await expect(board).toHaveAttribute('aria-pressed', 'true')
  await expect(
    page.getByRole('tooltip', { name: '工作区板已移到底部栏', exact: true })
  ).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(board).toHaveAttribute('aria-pressed', 'false')
  await reveal.focus()
  await page.mouse.move(900, 350)
  result.movedHintDismissedByBoard = true

  const captures = []
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme })
    await expect
      .poll(() => page!.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(theme === 'dark')
    await expect(async () => {
      await page.mouse.move(900, 350)
      await board.hover()
      await expect(page.getByRole('tooltip', { name: '工作区板', exact: true })).toBeVisible({
        timeout: 1000
      })
    }).toPass({ timeout: 5000, intervals: [250] })
    await page.mouse.move(900, 350)
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    await expect(page.getByRole('tooltip', { name: '工作区板', exact: true })).toHaveCount(0)
    const icons = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
        .filter(
          (button) =>
            button.hasAttribute('data-workspace-board-trigger') ||
            button.getAttribute('aria-label')?.startsWith('显示当前项')
        )
        .map((button) => {
          const svg = button.querySelector('svg')!
          const glyph = svg.getBoundingClientRect()
          const target = button.getBoundingClientRect()
          return {
            label: button.getAttribute('aria-label'),
            viewBox: svg.getAttribute('viewBox'),
            paths: Array.from(svg.querySelectorAll('path')).map((item) => item.getAttribute('d')),
            duotone: svg.querySelector('[opacity="0.2"]') !== null,
            hiddenFromAccessibility: svg.getAttribute('aria-hidden'),
            glyph: { width: glyph.width, height: glyph.height },
            target: { width: target.width, height: target.height }
          }
        })
    )
    assert.equal(icons.length, 2)
    for (const icon of icons) {
      const filename =
        icon.label === '工作区板' ? 'kanban-duotone.svg' : 'crosshair-simple-duotone.svg'
      const original = readFileSync(path.join(evidence, 'source', filename), 'utf8')
      assert.deepEqual(
        icon.paths,
        Array.from(original.matchAll(/<path\s+d="([^"]+)"/g), (match) => match[1])
      )
      assert.equal(icon.viewBox, '0 0 256 256')
      assert.ok(icon.duotone)
      assert.equal(icon.hiddenFromAccessibility, 'true')
      assert.ok(icon.target.width >= 36 && icon.target.height >= 36)
    }
    await board
      .locator('..')
      .locator('..')
      .screenshot({
        path: path.join(evidence, `desktop-toolbar-${theme}.png`),
        animations: 'disabled'
      })
    await board.click()
    await expect(board).toHaveAttribute('aria-pressed', 'true')
    await page.screenshot({ path: path.join(evidence, `desktop-board-${theme}.png`) })
    await page.keyboard.press('Escape')
    await expect(board).toHaveAttribute('aria-pressed', 'false')
    await board.focus()
    await page.keyboard.press('Enter')
    await expect(board).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Escape')
    await expect(board).toHaveAttribute('aria-pressed', 'false')
    captures.push({ theme, icons, mouseToggle: true, keyboardToggle: true, tooltip: true })
  }
  result.themes = captures
  if (checkTabClearance) {
    const { verifyTabClearance } =
      await import('../2026-12-03-workspace-board-tab-clearance/verify-tab-clearance.mts')
    await verifyTabClearance(page, evidence)
    result.tabClearancePassed = true
  }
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
