import assert from 'node:assert/strict'
import {
  copyFileSync,
  existsSync,
  globSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { parse } from 'smol-toml'
import { _electron, expect } from '@stablyai/playwright-test'
import { createPickerElectronFixture } from '../2026-11-28-model-picker-repair/picker-electron-fixture'
import { assertElectronResolvedIsolatedHome } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import {
  getElectronIsolatedKeychainArgs,
  getOrcaElectronLaunchArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = process.cwd()
const evidence = path.resolve('docs/reports/assets/2026-11-29-codex-account-add')
const build = path.resolve(process.argv[2] ?? 'out')
const prefix = process.argv[3] ?? (build.endsWith('.app') ? 'packaged-' : '')
assert.match(prefix, /^[a-z0-9-]*$/)
const keepAlive = setInterval(() => {}, 1000)
const viewport = { width: 1440, height: 960 }

async function main() {
  const temporary = mkdtempSync('/private/tmp/dravion-account-add-')
  const fixture = createPickerElectronFixture(root, build, temporary)
  const system = path.join(fixture.isolation.isolatedHome, '.codex')
  const systemConfig =
    'model="lane-model"\nmodel_provider="custom"\nforced_login_method="api"\ncli_auth_credentials_store="keyring"\nforced_chatgpt_workspace_id="fixture-workspace"\n[model_providers.custom]\nname="Fixture custom API"\nbase_url="https://fixture.invalid/v1"\nwire_api="responses"\n'
  const systemAuth = '{"OPENAI_API_KEY":"synthetic-system-key"}\n'
  writeFileSync(path.join(system, 'config.toml'), systemConfig)
  writeFileSync(path.join(system, 'auth.json'), systemAuth)
  copyFileSync(
    path.join(temporary, 'codex-scripted-cli.mjs'),
    path.join(temporary, 'codex-probe-cli.mjs')
  )
  copyFileSync(
    path.join(evidence, 'scripted-login-cli.mjs'),
    path.join(temporary, 'codex-scripted-cli.mjs')
  )
  const seedFile = path.join(fixture.profile, 'orca-data.json')
  const seed = JSON.parse(readFileSync(seedFile, 'utf8'))
  seed.settings.pluginSystemEnabled = false
  seed.settings.agentStatusHooksEnabled = false
  seed.settings.codexManagedAccounts = []
  seed.settings.activeCodexManagedAccountId = null
  seed.settings.activeCodexManagedAccountIdsByRuntime = { host: null, wsl: {} }
  writeFileSync(seedFile, JSON.stringify(seed))
  const allow = path.join(temporary, 'login-allow')
  const callsFile = path.join(temporary, 'login-calls.jsonl')
  const calls = () =>
    existsSync(callsFile) ? readFileSync(callsFile, 'utf8').trim().split('\n').map(JSON.parse) : []
  const control = (email: string, fail = false) => {
    rmSync(allow, { force: true })
    writeFileSync(path.join(temporary, 'login-control.json'), JSON.stringify({ email, fail }))
  }
  const record: Record<string, any> = {
    passed: false,
    build,
    viewport,
    checks: [],
    realModelRequests: 0,
    realLoginRequests: 0,
    boundary:
      'Hidden Electron and real IPC, subprocess launch, filesystem and persistence. Scripted CLI with synthetic identities; no real OAuth authorization.'
  }
  let app, page, child
  const errors: string[] = []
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
    child = app.process()
    record.graphics = await app.evaluate(({ app, BrowserWindow }) => ({
      features: app.getGPUFeatureStatus(),
      graphiteDisabled: app.commandLine.hasSwitch('disable-skia-graphite'),
      hidden: BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    }))
    assert.equal(record.graphics.graphiteDisabled, false)
    assert.equal(record.graphics.hidden, true)
    assertElectronResolvedIsolatedHome(
      await app.evaluate(({ app }) => app.getPath('home')),
      fixture.isolation
    )
    await app.evaluate('globalThis.__name = (value) => value')
    page = await app.firstWindow({ timeout: 30000 })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize(viewport)
    await page.locator('[data-app-rail-item="accounts"]').click()
    await page.getByRole('tab', { name: 'Codex', exact: true }).click()
    const panel = page.locator('[data-account-provider-panel="codex"]')
    await panel.waitFor({ state: 'visible' })
    await app.evaluate(
      (_electron, bin) => {
        process.env.PATH = `${bin}:${process.env.PATH}`
        process.env.OPENAI_API_KEY = 'synthetic-inherited-key'
        process.env.OPENAI_BASE_URL = 'https://synthetic.invalid/v1'
        process.env.CODEX_API_KEY = 'synthetic-inherited-codex-key'
      },
      path.join(temporary, 'bin')
    )
    const add = panel.getByRole('button', { name: '添加账户', exact: true })
    const shot = async (name: string) => {
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({
        path: path.join(evidence, `${prefix}${name}.png`),
        animations: 'disabled'
      })
    }
    const state = () => page.evaluate(() => window.api.codexAccounts.list())
    const persistedSettings = () => {
      const files = globSync('**/profile-state.db', { cwd: fixture.profile })
      assert.equal(files.length, 1)
      const db = new DatabaseSync(path.join(fixture.profile, files[0]!), { readOnly: true })
      try {
        const row = db
          .prepare('SELECT payload FROM profile_state_documents WHERE domain = ?')
          .get('settings')
        assert.ok(row && typeof row.payload === 'string')
        return JSON.parse(row.payload)
      } finally {
        db.close()
      }
    }
    const systemUnchanged = () => {
      assert.equal(readFileSync(path.join(system, 'config.toml'), 'utf8'), systemConfig)
      assert.equal(readFileSync(path.join(system, 'auth.json'), 'utf8'), systemAuth)
      assert.deepEqual(readFileSync(fixture.databasePath), fixture.originalDatabase)
    }
    control('cancel@example.test')
    await add.click()
    await expect(
      panel.getByText('https://auth.openai.com/oauth/authorize?state=synthetic-test', {
        exact: true
      })
    ).toBeVisible()
    await shot('pending-login')
    await panel.getByRole('button', { name: '取消', exact: true }).click()
    await expect(add).toBeEnabled()
    assert.equal((await state()).accounts.length, 0)
    assert.deepEqual(readdirSync(path.join(fixture.profile, 'codex-accounts')), [])
    systemUnchanged()
    record.checks.push(
      'Add reaches OAuth prompt under custom provider; cancellation removes the candidate home and leaves system/CC Switch files unchanged'
    )

    control('added@example.test')
    await add.click()
    await expect.poll(() => calls().length).toBe(2)
    writeFileSync(allow, 'complete synthetic login')
    await expect(add).toBeEnabled()
    const added = (await state()).accounts[0]
    assert.equal(added.email, 'added@example.test')
    assert.equal((await state()).activeAccountId, added.id)
    await expect
      .poll(() => {
        const persisted = persistedSettings().codexManagedAccounts
        return persisted.some((a) => a.id === added.id && a.email === 'added@example.test')
      })
      .toBe(true)
    await expect(panel.getByText('added@example.test', { exact: true }).first()).toBeVisible()
    await shot('account-added')
    systemUnchanged()
    record.checks.push(
      'Completed login is persisted, displayed and selected with a private auth.json'
    )

    const managed = persistedSettings().codexManagedAccounts[0].managedHomePath
    const managedConfig = parse(readFileSync(path.join(managed, 'config.toml'), 'utf8'))
    assert.equal(managedConfig.model_provider, 'openai')
    assert.equal(managedConfig.cli_auth_credentials_store, 'file')
    assert.equal(managedConfig.forced_login_method, undefined)
    assert.equal(managedConfig.openai_base_url, undefined)
    record.persistentLoginMethodRestrictionAbsent = true
    const originalAuth = readFileSync(path.join(managed, 'auth.json'), 'utf8')
    control('refused@example.test', true)
    await panel.getByRole('button', { name: /重新.*(验证|认证|登录)/ }).click()
    await expect.poll(() => calls().length).toBe(3)
    await expect(add).toBeEnabled()
    assert.equal(readFileSync(path.join(managed, 'auth.json'), 'utf8'), originalAuth)
    assert.equal((await state()).accounts[0].email, 'added@example.test')
    assert.equal(existsSync(path.join(managed, '.orca-reauth-login')), false)
    await expect(page.getByText(/Synthetic account sign-in failed/).first()).toBeVisible()
    await shot('failed-reauth-preserved')
    record.checks.push('Failed reauthentication is visible and preserves the previous login')

    control('reauthed@example.test')
    await panel.getByRole('button', { name: /重新.*(验证|认证|登录)/ }).click()
    await expect.poll(() => calls().length).toBe(4)
    writeFileSync(allow, 'complete replacement')
    await expect(add).toBeEnabled()
    await expect.poll(async () => (await state()).accounts[0]?.email).toBe('reauthed@example.test')
    await expect
      .poll(() => persistedSettings().codexManagedAccounts[0]?.email)
      .toBe('reauthed@example.test')
    assert.equal(existsSync(path.join(managed, '.orca-reauth-login')), false)
    systemUnchanged()
    record.checks.push(
      'Successful reauthentication replaces only the selected account credential and cleans staging'
    )
    await page.reload()
    await expect.poll(async () => (await state()).accounts[0]?.email).toBe('reauthed@example.test')
    record.checks.push('Reload retains the added account and selected identity')
    record.calls = calls()
    assert.equal(record.calls.length, 4)
    assert.ok(
      record.calls.every((call) => call.managedOAuthConfig && call.forcedWorkspacePreserved)
    )
    assert.equal(
      await app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().every((w) => !w.isVisible())
      ),
      true
    )
    assert.deepEqual(errors, [])
    record.passed = true
  } catch (error) {
    record.failure = String(error)
    if (page) {
      record.dom = await page
        .locator('body')
        .innerText()
        .catch(() => '')
      await page.screenshot({ path: path.join(evidence, `${prefix}failure.png`) }).catch(() => {})
    }
    throw error
  } finally {
    if (app) await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: fixture.profile })
    record.processExited = !child || child.exitCode !== null || child.signalCode !== null
    record.loginProcessesExited = calls().every(({ pid }) => {
      try {
        process.kill(pid, 0)
        return false
      } catch {
        return true
      }
    })
    rmSync(temporary, { recursive: true, force: true })
    record.profileRemoved = !existsSync(temporary)
    record.pageErrors = errors
    writeFileSync(
      path.join(evidence, `${prefix}app-result.json`),
      JSON.stringify(record, null, 2) + '\n'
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
