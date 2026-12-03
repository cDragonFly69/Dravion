import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import type { ChildProcess } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication } from '@stablyai/playwright-test'
import { createCodeThemeFixture } from '../2026-11-28-code-themes-conversations/code-theme-fixture'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime'
import { assertElectronResolvedIsolatedHome } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import {
  getOrcaElectronLaunchArgs,
  getElectronIsolatedKeychainArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import {
  createStructuredAgentSessionOperationId,
  structuredAgentSessionCreateFingerprint
} from '../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation'

const root = process.cwd()
const build = path.resolve(process.argv[2] ?? 'out')
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-tabbar-spacing')
const keepAlive = setInterval(() => {}, 1000)
async function main() {
  const temporary = mkdtempSync('/private/tmp/dravion-code-theme-tabbar-')
  const fixture = createCodeThemeFixture(root, build, temporary)
  const tracker = createOwnedProcessTracker(temporary)
  const seedPath = path.join(fixture.profile, 'orca-data.json')
  const seed = JSON.parse(readFileSync(seedPath, 'utf8'))
  seed.settings.theme = 'light'
  seed.ui.sidebarWidth = 280
  writeFileSync(seedPath, JSON.stringify(seed))
  const prefix = fixture.packaged ? 'packaged-' : 'electron-'
  const record: Record<string, unknown> & { checks: unknown[]; errors: string[] } = {
    passed: false,
    checks: [],
    errors: [],
    realModelRequests: 0,
    build
  }
  let app: ElectronApplication | undefined
  let processHandle: ChildProcess | undefined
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
    const page = await app.firstWindow({ timeout: 30000 })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (error) => record.errors.push(error.message))
    await page.setViewportSize({ width: 1440, height: 900 })
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    const runtime = await createCodeThemeRuntime(page, temporary, evidence)
    async function createChat() {
      const sessionId = randomUUID()
      const created = await runtime.rpc<{ ok: boolean }>('agentSession.create', {
        worktree: runtime.workspace,
        agent: 'codex',
        envelope: {
          sessionId,
          expectedRuntimeFence: null,
          clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
          payloadFingerprint: structuredAgentSessionCreateFingerprint({
            sessionId,
            worktree: runtime.workspace,
            agent: 'codex'
          })
        }
      })
      assert.ok(created.ok)
      await expect
        .poll(async () => (await runtime.tabs()).some((tab) => tab.sessionId === sessionId))
        .toBe(true)
      return (await runtime.tabs()).find((tab) => tab.sessionId === sessionId)!
    }
    const first = await createChat()
    await runtime.activate(first)
    async function header(name: string) {
      const controls = page.locator('[data-titlebar-left-controls]:visible').first()
      const strip = page.locator('[data-tab-strip-scroller]:visible').first()
      const a = await controls.boundingBox()
      const b = await strip.boundingBox()
      assert.ok(a && b && b.x >= a.x + a.width - 1, `${name}: header overlaps tabs`)
      const buttons = await controls.locator('button').evaluateAll((nodes) =>
        nodes.map((button) => {
          const rect = button.getBoundingClientRect()
          const point = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
          return {
            text: button.getAttribute('aria-label') ?? button.textContent,
            width: rect.width,
            height: rect.height,
            disabled: button.disabled,
            reachable: point === button || button.contains(point)
          }
        })
      )
      assert.ok(
        buttons.every(
          (button) =>
            button.width >= 36 && button.height >= 36 && (button.disabled || button.reachable)
        ),
        JSON.stringify(buttons)
      )
      await page.evaluate(() => document.fonts.ready)
      await page.mouse.move(1100, 700)
      await page.screenshot({
        path: path.join(evidence, `${prefix}${name}.png`),
        animations: 'disabled'
      })
      await page.screenshot({
        path: path.join(evidence, `${prefix}${name}-header.png`),
        clip: { x: 0, y: 0, width: Math.min(page.viewportSize()!.width, 1000), height: 78 },
        animations: 'disabled'
      })
      record.checks.push({ name, controls: a, tabs: b, buttons })
    }
    await header('light')
    const plus = page.locator('[data-contextual-tour-target="tab-create-menu"]:visible').first()
    await plus.click()
    await expect(page.getByRole('menu')).toBeVisible()
    await page.keyboard.press('Escape')
    const second = await createChat()
    await runtime.activate(first)
    const inactive = page.locator(`[data-tab-id="${second.id}"]`)
    await inactive.hover()
    await inactive.locator('[data-tab-close-button]').click()
    await expect(inactive).toHaveCount(0)
    await expect(page.locator(`[data-tab-id="${first.id}"]`)).toHaveAttribute('data-active', 'true')
    record.checks.push({ name: 'new menu opens; close inactive tab preserves active conversation' })
    await page.getByRole('button', { name: '切换侧边栏', exact: true }).first().click()
    await header('collapsed')
    await page.getByRole('button', { name: '切换侧边栏', exact: true }).first().click()
    await page.evaluate(async () => {
      await window.api.ui.set({ sidebarWidth: 220 })
      await window.api.settings.set({ theme: 'dark' })
    })
    await page.reload()
    await expect(page.locator(`[data-tab-id="${first.id}"]`)).toBeVisible()
    await page.setViewportSize({ width: 820, height: 720 })
    await header('dark-narrow')
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.locator('[data-code-mode-toggle]:visible').click()
    await expect(page.locator('[data-code-mode]')).toBeVisible()
    await expect(
      page.frameLocator('[data-code-mode] iframe').locator('.monaco-workbench')
    ).toBeVisible({ timeout: 45000 })
    await expect(
      page.locator('[data-code-mode]').getByRole('button', { name: '刷新', exact: true })
    ).toBeEnabled({ timeout: 45000 })
    const dock = page.locator('[data-code-conversations]')
    const dockTabs = dock.locator('[data-tab-strip-scroller]').first()
    await expect(dockTabs).toBeVisible({ timeout: 45000 })
    const dockRect = await dock.boundingBox()
    const dockTabRect = await dockTabs.boundingBox()
    assert.ok(
      dockRect && dockTabRect && dockTabRect.x - dockRect.x <= 4,
      'Code dock must not inherit main header spacing'
    )
    await dock.locator('[data-contextual-tour-target="tab-create-menu"]').click()
    await expect(page.getByRole('menu')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.screenshot({
      path: path.join(evidence, `${prefix}code-dock.png`),
      animations: 'disabled'
    })
    await page.locator('[data-code-mode-toggle]:visible').click()
    await expect(page.locator('[data-collaboration-mode]')).not.toHaveAttribute(
      'aria-hidden',
      'true'
    )
    await header('returned')
    record.checks.push({ name: 'Code/Dravion mode round trip; dock spacing and new-tab menu' })
    record.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
    assert.equal(record.hidden, true)
    assert.deepEqual(record.errors, [])
    record.passed = true
  } catch (error) {
    record.failure = String(error)
    console.error(error)
    writeFileSync(
      path.join(evidence, `${prefix}result.json`),
      `${JSON.stringify(record, null, 2)}\n`
    )
    if (app) {
      const windows = app.windows()
      if (windows[0]) {
        await windows[0].screenshot({
          path: path.join(evidence, `${prefix}failure.png`),
          animations: 'disabled'
        })
      }
    }
    throw error
  } finally {
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: fixture.profile })
    }
    record.processCleanup = await tracker.cleanup(fixture.profile)
    record.processClosed = processHandle
      ? processHandle.exitCode !== null || processHandle.signalCode !== null
      : true
    rmSync(temporary, { recursive: true, force: true })
    record.temporaryRemoved = true
    writeFileSync(
      path.join(evidence, `${prefix}result.json`),
      `${JSON.stringify(record, null, 2)}\n`
    )
    console.log(JSON.stringify(record))
  }
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
