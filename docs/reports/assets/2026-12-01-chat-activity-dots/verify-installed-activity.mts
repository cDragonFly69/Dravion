import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { getElectronIsolatedKeychainArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args.ts'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown.ts'
import { createCodeThemeFixture } from '../2026-11-28-code-themes-conversations/code-theme-fixture.ts'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime.ts'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes.ts'
import { createPickerNativeHistory } from '../2026-11-28-model-picker-repair/picker-electron-runtime.ts'

const [build, destination] = process.argv.slice(2)
assert.ok(build?.endsWith('.app') && destination)
const evidence = path.resolve(destination)
mkdirSync(evidence)
const temporary = mkdtempSync('/private/tmp/dravion-code-theme-chat-activity-')
const profile = path.join(temporary, 'profile')
const tracker = createOwnedProcessTracker(temporary)
const errors: string[] = []
const checks: string[] = []
const record: Record<string, unknown> = { passed: false, syntheticState: true, viewport: { width: 1440, height: 960 }, errors, checks }
let app: ElectronApplication | undefined
let renderer: Page | undefined
let failure: unknown
try {
  const executable = path.resolve(build, 'Contents/MacOS/Tavro')
  const fixtureBundle = path.join(temporary, 'Fixture Preparation.app')
  mkdirSync(path.join(fixtureBundle, 'Contents/MacOS'), { recursive: true })
  symlinkSync(executable, path.join(fixtureBundle, 'Contents/MacOS/Dravion'))
  symlinkSync(path.resolve(build, 'Contents/Resources'), path.join(fixtureBundle, 'Contents/Resources'))
  const fixture = createCodeThemeFixture(process.cwd(), fixtureBundle, temporary)
  const stateFile = path.join(profile, 'orca-data.json')
  const state = JSON.parse(readFileSync(stateFile, 'utf8'))
  state.settings.theme = 'light'
  for (const [agent, env] of Object.entries(state.settings.agentDefaultEnv)) {
    state.settings.agentDefaultEnv[agent] = Object.fromEntries(Object.entries(env as Record<string, string>).map(([key, value]) => [key.replace(/^ORCA_/, 'TAVRO_'), value]))
    const command = path.join(temporary, 'bin', agent)
    writeFileSync(command, readFileSync(command, 'utf8').replaceAll('ORCA_', 'TAVRO_'), { mode: 0o700 })
  }
  writeFileSync(stateFile, JSON.stringify(state))
  app = await _electron.launch({
    executablePath: executable,
    args: [...getElectronIsolatedKeychainArgs(), '-ApplePersistenceIgnoreState', 'YES', `--user-data-dir=${profile}`],
    env: { ...fixture.env, TAVRO_BACKGROUND_LAUNCH: '1', TAVRO_E2E_HEADLESS: '1', ORCA_BACKGROUND_LAUNCH: '1', ORCA_E2E_HEADLESS: '1', NODE_ENV: 'development' },
    timeout: 45000
  })
  const launch = await app.evaluate(({ app, BrowserWindow }) => ({ version: app.getVersion(), home: app.getPath('home'), hidden: BrowserWindow.getAllWindows().every((window) => !window.isVisible()) }))
  assert.equal(launch.hidden, true)
  assert.equal(launch.home, path.join(profile, 'home'))
  record.launch = { version: launch.version, hidden: launch.hidden }
  renderer = await app.firstWindow()
  renderer.setDefaultTimeout(15000)
  renderer.on('pageerror', (error) => errors.push(error.message))
  await renderer.setViewportSize({ width: 1440, height: 960 })
  const runtime = await createCodeThemeRuntime(renderer, temporary, evidence)
  const history = await createPickerNativeHistory(runtime)
  rmSync(path.join(temporary, 'codex-reply-allowed'))
  await runtime.editor(history.tab).fill('Synthetic activity verification: keep the local reply open.')
  await runtime.pane(history.tab).getByRole('button', { name: '发送', exact: true }).click()
  const dots = runtime.pane(history.tab).locator('[data-native-chat-activity-dots]')
  await expect(dots).toBeVisible({ timeout: 30000 })
  await expect(dots).toHaveAttribute('aria-hidden', 'true')
  await expect(runtime.pane(history.tab).locator('[data-native-chat-turn-activity] .loading-spinner')).toHaveCount(0)
  record.activity = await dots.evaluate((element) => ({ visibilityState: document.visibilityState, hiddenMark: element.hasAttribute('data-window-hidden'), animations: element.getAnimations({ subtree: true }).length, bounds: element.getBoundingClientRect().toJSON() }))
  const activity = record.activity as { visibilityState: string; hiddenMark: boolean; animations: number }
  if (activity.visibilityState === 'hidden') {
    assert.equal(activity.hiddenMark, true)
    assert.equal(activity.animations, 0)
  }
  await renderer.screenshot({ path: path.join(evidence, 'chat-waiting.png'), caret: 'hide' })
  checks.push('Signed app displays the new decorative dots on a real local streamed turn; the old spinner is absent')

  await renderer.getByRole('button', { name: 'Code 模式', exact: true }).click()
  const frame = renderer.frameLocator('[data-code-mode] iframe')
  await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60000 })
  const decline = frame.getByRole('button', { name: /No, I don.t trust/ })
  if (await decline.count()) await decline.click()
  await expect(dots).toBeVisible()
  await renderer.screenshot({ path: path.join(evidence, 'code-waiting.png'), caret: 'hide' })
  checks.push('Code keeps the same running session and the same reply activity mark')

  await runtime.pane(history.tab).getByRole('button', { name: /^停止/ }).click()
  await expect.poll(async () => (await runtime.history(history.sessionId)).working).toBe(false)
  await expect(dots).toHaveCount(0)
  await renderer.screenshot({ path: path.join(evidence, 'code-stopped.png'), caret: 'hide' })
  checks.push('Real Stop completes the local turn and removes the activity mark')
  assert.equal(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().every((window) => !window.isVisible())), true)
  assert.deepEqual(errors, [])
  record.passed = true
} catch (error) {
  failure = error
  record.failure = String(error)
  if (renderer && !renderer.isClosed()) {
    try {
      record.shell = await renderer.locator('body').ariaSnapshot({ timeout: 5000 })
      await renderer.screenshot({ path: path.join(evidence, 'failure.png'), timeout: 5000 })
    } catch (captureError) { record.captureError = String(captureError) }
  }
} finally {
  const cleanupErrors: string[] = []
  if (app) await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile }).catch((error) => cleanupErrors.push(String(error)))
  record.cleanup = await tracker.cleanup(profile).catch((error) => cleanupErrors.push(String(error)))
  if (cleanupErrors.length) { record.cleanupErrors = cleanupErrors; record.passed = false; failure ??= new Error(cleanupErrors.join('\n')) }
  rmSync(temporary, { recursive: true, force: true })
  record.temporaryRemoved = !existsSync(temporary)
  writeFileSync(path.join(evidence, 'result.json'), `${JSON.stringify(record, null, 2)}\n`)
}
if (failure) throw failure
console.log(JSON.stringify(record))
