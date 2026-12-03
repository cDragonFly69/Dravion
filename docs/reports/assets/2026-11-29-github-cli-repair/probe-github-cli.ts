import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { createPickerElectronFixture } from '../2026-11-28-model-picker-repair/picker-electron-fixture'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes'
import {
  getOrcaElectronLaunchArgs,
  getElectronIsolatedKeychainArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

async function main() {
  const [buildArg, destination] = process.argv.slice(2)
  assert.ok(buildArg && destination)
  const build = path.resolve(buildArg)
  const evidence = path.resolve(destination)
  assert.equal(existsSync(evidence), false)
  mkdirSync(evidence, { recursive: true })
  const temporary = mkdtempSync('/private/tmp/dravion-code-theme-github-cli-')
  const tracker = createOwnedProcessTracker(temporary)
  const record: Record<string, unknown> = { passed: false, viewport: { width: 1440, height: 960 } }
  let app: ElectronApplication | undefined
  let page: Page | undefined
  let failure: unknown
  try {
    const fixture = createPickerElectronFixture(process.cwd(), build, temporary)
    const project = path.join(temporary, 'github-cli-fixture')
    mkdirSync(project)
    const git = (args: string[]) => execFileSync('/usr/bin/git', args, {
      cwd: project, encoding: 'utf8', timeout: 10_000
    })
    git(['init', '-q', '-b', 'main'])
    writeFileSync(path.join(project, 'README.md'), '# GitHub CLI repair verification\n')
    git(['add', 'README.md'])
    git(['-c', 'user.name=Verification', '-c', 'user.email=verification@localhost', 'commit', '-qm', 'Fixture'])
    git(['remote', 'add', 'origin', 'https://github.com/cDragonFly69/Dravion.git'])
    const statePath = path.join(fixture.profile, 'orca-data.json')
    const state = JSON.parse(readFileSync(statePath, 'utf8'))
    state.settings.defaultTaskSource = 'github'
    state.settings.defaultTaskViewPreset = 'all'
    writeFileSync(statePath, JSON.stringify(state))
    writeFileSync(path.join(fixture.isolation.isolatedHome, '.zshenv'),
      'export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"\n')
    app = await _electron.launch({
      ...(fixture.packaged ? { executablePath: path.join(build, 'Contents/MacOS/Dravion') } : {}),
      args: fixture.packaged
        ? [...getElectronIsolatedKeychainArgs(), '-ApplePersistenceIgnoreState', 'YES', `--user-data-dir=${fixture.profile}`]
        : getOrcaElectronLaunchArgs(path.join(fixture.application, 'out/main/index.js'), false),
      env: { ...fixture.env, GH_CONFIG_DIR: path.join(temporary, 'gh-config'), GH_PROMPT_DISABLED: '1',
        GH_TELEMETRY: 'false', ORCA_BACKGROUND_LAUNCH: '1', ORCA_E2E_HEADLESS: '1', NODE_ENV: 'development' },
      timeout: 45_000
    })
    record.identity = await app.evaluate(({ app, BrowserWindow }) => ({
      home: app.getPath('home'), hidden: BrowserWindow.getAllWindows().every((w) => !w.isVisible())
    }))
    assert.deepEqual(record.identity, { home: fixture.isolation.isolatedHome, hidden: true })
    page = await app.firstWindow()
    page.setDefaultTimeout(20_000)
    await page.setViewportSize({ width: 1440, height: 960 })
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    const rpc = async (method: string, params: unknown) => {
      const response = await page!.evaluate(({ method, params }) => window.api.runtime.call({ method, params }), { method, params })
      assert.equal(response.ok, true, `RPC ${method}: ${JSON.stringify(response)}`)
      if (!response.ok) throw new Error(`RPC ${method} failed`)
      return response.result
    }
    await rpc('repo.add', { path: project })
    await page.reload()
    await page.waitForFunction(() => Boolean(window.api?.preflight))
    record.preflightBefore = await page.evaluate(() => window.api.preflight.check({ force: true }))
    await page.locator('[data-app-rail-item="tasks"]').click()
    await expect(page.getByRole('alert').filter({ hasText: 'GitHub CLI 尚未登录或凭据已失效' })).toBeVisible({ timeout: 30_000 })
    await app.evaluate(() => { process.env.PATH = '/usr/bin:/bin:/usr/sbin:/sbin' })
    record.missing = await rpc('github.listWorkItems', { repo: project, query: 'is:issue is:open', noCache: true })
    assert.equal((record.missing as { errors: { issues: { code: string } } }).errors.issues.code, 'github.cliUnavailable')
    const authAlert = page.getByRole('alert').filter({ hasText: 'GitHub CLI 尚未登录或凭据已失效' })
    await authAlert.getByRole('button', { name: '重试', exact: true }).click()
    await expect(authAlert).toBeVisible({ timeout: 45_000 })
    await expect(authAlert.getByRole('button', { name: '重试', exact: true })).toBeEnabled({ timeout: 45_000 })
    await expect(authAlert.locator('code')).toHaveText('gh auth login --hostname github.com')
    await authAlert.getByRole('button', { name: '复制登录命令', exact: true }).click()
    record.clipboard = await app.evaluate(({ clipboard }) => clipboard.readText())
    assert.equal(record.clipboard, 'gh auth login --hostname github.com')
    record.recoveredPath = await app.evaluate(() => process.env.PATH?.split(':').includes('/opt/homebrew/bin'))
    assert.equal(record.recoveredPath, true)
    record.preflightAfter = await page.evaluate(() => window.api.preflight.check())
    assert.deepEqual((record.preflightAfter as { gh: unknown }).gh, { installed: true, authenticated: false })
    record.auth = await rpc('github.listWorkItems', { repo: project, query: 'is:issue is:open', noCache: true })
    assert.equal((record.auth as { errors: { issues: { code: string } } }).errors.issues.code, 'github.authRequired')
    await page.screenshot({ path: path.join(evidence, 'sign-in-required.png'), animations: 'disabled' })
    record.authUi = await authAlert.ariaSnapshot()
    record.finalWindowsHidden = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().every((w) => !w.isVisible()))
    assert.equal(record.finalWindowsHidden, true)
    record.passed = true
  } catch (error) {
    failure = error
    record.failure = String(error)
    if (page && !page.isClosed()) {
      record.failureUi = await page.locator('body').ariaSnapshot()
      await page.screenshot({ path: path.join(evidence, 'failure.png') })
    }
  } finally {
    if (app) await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: path.join(temporary, 'profile') })
    record.cleanup = await tracker.cleanup(path.join(temporary, 'profile'))
    rmSync(temporary, { recursive: true, force: true })
    record.temporaryRemoved = true
    writeFileSync(path.join(evidence, 'result.json'), JSON.stringify(record, null, 2))
  }
  if (failure) throw failure
  console.log(JSON.stringify({ passed: true, evidence }))
}
const keepAlive = setInterval(() => {}, 1_000)
main().catch((error) => { console.error(error); process.exitCode = 1 }).finally(() => clearInterval(keepAlive))
