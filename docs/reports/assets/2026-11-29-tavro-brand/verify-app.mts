import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { createFreeModelFixture } from '../2026-11-28-free-model-routing/free-model-fixture'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime'
import { createRoutingChat } from '../2026-11-28-free-model-routing/routing-app-runtime'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes'
import { assertElectronResolvedIsolatedHome } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { getElectronIsolatedKeychainArgs, getOrcaElectronLaunchArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = process.cwd()
const build = path.resolve(process.argv[2] ?? 'out')
const evidence = path.resolve(process.argv[3] ?? path.join(import.meta.dirname, 'app'))
const temporary = mkdtempSync('/private/tmp/dravion-code-theme-tavro-')
const { fixture } = createFreeModelFixture(root, path.join(root, 'out'), temporary)
const packaged = build.endsWith('.app')
if (!packaged) {
  const pin = JSON.parse(readFileSync(path.join(root, 'config/code-server-runtime.json'), 'utf8'))
  const destination = path.join(fixture.application, pin.runtimeDirectory)
  mkdirSync(path.dirname(destination), { recursive: true })
  symlinkSync(path.join(root, pin.runtimeDirectory), destination)
}
const tracker = createOwnedProcessTracker(temporary)
const viewport = { width: 1440, height: 960 }
mkdirSync(evidence, { recursive: true })
const record = { passed: false, viewport, checks: [] as string[], errors: [] as string[], boundary: 'Hidden real Electron, isolated HOME and profile, synthetic provider accounts. No real sign-in, model request or user data modification.' } as Record<string, unknown> & { passed: boolean; checks: string[]; errors: string[] }
let app: ElectronApplication | undefined
let page: Page | undefined
let child
const onUnhandled = (error: unknown) => record.errors.push(`Unhandled launch rejection: ${String(error)}`)
process.on('unhandledRejection', onUnhandled)
const keepAlive = setInterval(() => {}, 1000)
try {
  app = await _electron.launch({
    ...(packaged ? { executablePath: path.join(build, 'Contents/MacOS/Tavro') } : {}),
    args: [...(packaged ? [...getElectronIsolatedKeychainArgs(), '-ApplePersistenceIgnoreState', 'YES'] : getOrcaElectronLaunchArgs(path.join(fixture.application, 'out/main/index.js'), false)), `--user-data-dir=${fixture.profile}`],
    env: { ...fixture.env, ORCA_BACKGROUND_LAUNCH: '1', ORCA_E2E_HEADLESS: '1', NODE_ENV: 'development' },
    timeout: 45000
  })
  child = app.process()
  tracker.observe()
  assertElectronResolvedIsolatedHome(await app.evaluate(({ app }) => app.getPath('home')), fixture.isolation)
  record.identity = await app.evaluate(({ app, BrowserWindow }) => ({ name: app.getName(), version: app.getVersion(), packaged: app.isPackaged, userData: app.getPath('userData'), visibleWindows: BrowserWindow.getAllWindows().filter((w) => w.isVisible()).length }))
  assert.equal((record.identity as { visibleWindows: number }).visibleWindows, 0)
  assert.match((record.identity as { name: string }).name, /^Tavro/)
  await app.evaluate('globalThis.__name = (value) => value')
  page = await app.firstWindow({ timeout: 30000 })
  page.setDefaultTimeout(12000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  await page.setViewportSize(viewport)
  await expect(page.getByRole('heading', { name: 'Tavro', exact: true })).toBeVisible()
  await page.screenshot({ path: path.join(evidence, '01-home.png'), animations: 'disabled' })
  record.checks.push('Home title and application identity use Tavro; all windows remain hidden')
  const openAccount = async () => {
    await page!.locator('[data-app-rail-item="account"]').click()
    await page!.getByRole('menuitem', { name: /^设置/ }).click()
    await page!.getByRole('button', { name: 'Tavro 账户', exact: true }).click()
    await expect(page!.getByRole('heading', { name: 'Tavro 账户', exact: true })).toBeVisible()
    assert.doesNotMatch(await page!.locator('body').innerText(), /\b(?:Orca|Dravion)\b/)
  }
  await openAccount()
  await page.screenshot({ path: path.join(evidence, '02-account-light.png'), animations: 'disabled' })
  await page.evaluate(() => window.api.settings.set({ theme: 'dark' }))
  await page.reload()
  await openAccount()
  await page.screenshot({ path: path.join(evidence, '03-account-dark.png'), animations: 'disabled' })
  record.checks.push('Account page, navigation, breadcrumb, mobile and relay copy: no stale brand in light or dark mode')
  await page.setViewportSize({ width: 920, height: 680 })
  await page.screenshot({ path: path.join(evidence, '04-account-compact.png'), animations: 'disabled' })
  await page.setViewportSize(viewport)
  await page.getByRole('button', { name: '返回应用', exact: true }).click()
  const runtime = await createCodeThemeRuntime(page, temporary, evidence)
  const tab = await createRoutingChat(runtime)
  await runtime.activate(tab)
  await runtime.editor(tab).fill('Tavro draft survives switching modes and reopening the app.')
  await page.locator('[data-code-mode-toggle]:visible').click()
  await expect(page.locator('[data-code-mode-toggle]:visible')).toContainText('Tavro')
  await expect(page.locator('[data-code-mode] iframe')).toBeVisible({ timeout: 60000 })
  const frame = page.frameLocator('[data-code-mode] iframe')
  await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60000 })
  await expect(page.locator('[data-code-mode] [role="alert"]')).toHaveCount(0)
  await expect(runtime.editor(tab)).toHaveText('Tavro draft survives switching modes and reopening the app.')
  await page.screenshot({ path: path.join(evidence, '05-code-mode.png'), animations: 'disabled' })
  await page.locator('[data-code-mode-toggle]:visible').click()
  await expect(runtime.editor(tab)).toHaveText('Tavro draft survives switching modes and reopening the app.')
  await page.reload()
  await runtime.activate(tab)
  await expect(runtime.editor(tab)).toHaveText('Tavro draft survives switching modes and reopening the app.')
  record.checks.push('Code workbench connects with Tavro label; shared chat draft survives mode switching and reload')
  record.providers = await page.evaluate(async () => ({ codex: (await window.api.ccSwitch.list('codex')).length, claude: (await window.api.ccSwitch.list('claude')).length }))
  assert.deepEqual(record.providers, { codex: 14, claude: 18 })
  assert.deepEqual(record.errors, [])
  record.passed = true
} catch (error) {
  record.error = error instanceof Error ? error.stack : String(error)
  if (page) {
    await page.screenshot({ path: path.join(evidence, 'failure.png') }).catch(() => {})
    writeFileSync(path.join(evidence, 'failure-dom.txt'), await page.locator('body').innerText().catch(() => 'unavailable'))
  }
} finally {
  if (app && child) { tracker.observe(); await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: fixture.profile }).catch((error) => { record.closeError = String(error) }) }
  const cleanup = await tracker.cleanup(fixture.profile)
  record.processCleanup = { remaining: cleanup.remaining, observationErrors: cleanup.observationErrors }
  rmSync(temporary, { recursive: true, force: true })
  record.temporaryRemoved = !existsSync(temporary)
  clearInterval(keepAlive)
  process.off('unhandledRejection', onUnhandled)
  writeFileSync(path.join(evidence, 'result.json'), JSON.stringify(record, null, 2) + '\n')
  console.log(JSON.stringify(record))
  process.exitCode = record.passed ? 0 : 1
}
