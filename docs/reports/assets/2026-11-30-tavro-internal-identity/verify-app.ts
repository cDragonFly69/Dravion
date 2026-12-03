import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { _electron } from '@stablyai/playwright-test'
import { createElectronHomeIsolation, assertElectronResolvedIsolatedHome } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { getElectronIsolatedKeychainArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

async function main() {
  const evidence = import.meta.dirname
  const build = path.resolve(process.argv[2] ?? 'dist/mac-arm64/Tavro.app')
  const temporary = mkdtempSync('/private/tmp/tavro-identity-smoke-')
  const isolation = createElectronHomeIsolation({
    inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'en_US.UTF-8' },
    launchEnv: {}, extraEnv: {}, userDataDir: temporary
  })
  const record: Record<string, unknown> = {
    passed: false, build, viewport: { width: 1440, height: 960 },
    boundary: 'Signed production app, hidden renderer and isolated synthetic profile; no real credentials or model requests.'
  }
  const errors: string[] = []
  let app: Awaited<ReturnType<typeof _electron.launch>> | undefined
  try {
    app = await _electron.launch({
      executablePath: path.join(build, 'Contents/MacOS/Tavro'),
      args: [...getElectronIsolatedKeychainArgs(), '-ApplePersistenceIgnoreState', 'YES', `--user-data-dir=${temporary}`],
      env: { ...isolation.env, TAVRO_BACKGROUND_LAUNCH: '1', TAVRO_E2E_HEADLESS: '1' },
      timeout: 45000
    })
    const identity = await app.evaluate(({ app }) => ({ name: app.getName(), version: app.getVersion(), home: app.getPath('home'), userData: app.getPath('userData') }))
    assertElectronResolvedIsolatedHome(identity.home, isolation)
    assert.equal(identity.name, 'Tavro')
    assert.equal(identity.userData, temporary)
    const page = await app.firstWindow({ timeout: 30000 })
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewportSize({ width: 1440, height: 960 })
    await page.waitForFunction(() => (document.querySelector('#root')?.textContent?.trim().length ?? 0) > 20, { timeout: 30000 })
    const hidden = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().every(window => !window.isVisible()))
    assert.equal(hidden, true)
    await page.screenshot({ path: path.join(evidence, 'packaged-startup.png'), animations: 'disabled' })
    record.identity = { name: identity.name, version: identity.version, isolatedHome: true, isolatedUserData: true }
    record.hidden = hidden
    record.pageTitle = await page.title()
    record.visibleText = (await page.locator('body').innerText()).slice(0, 2000)
    assert.deepEqual(errors, [])
    record.passed = true
  } finally {
    if (app) {
      await closeElectronAppForE2E(app)
      record.processExited = app.process().exitCode !== null || app.process().signalCode !== null
    }
    rmSync(temporary, { recursive: true, force: true })
    record.errors = errors
    writeFileSync(path.join(evidence, 'packaged-startup.json'), JSON.stringify(record, null, 2) + '\n')
    console.log(JSON.stringify(record, null, 2))
  }
}

main().catch(error => { console.error(error); process.exitCode = 1 })
