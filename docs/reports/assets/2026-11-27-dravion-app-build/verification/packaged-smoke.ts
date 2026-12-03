import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { getE2ECompletedOnboardingProfile } from '/Users/dragonfly/codeproject/Dravion/tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import { createElectronHomeIsolation, assertElectronResolvedIsolatedHome } from '/Users/dragonfly/codeproject/Dravion/tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { closeElectronAppForE2E } from '/Users/dragonfly/codeproject/Dravion/tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = '/Users/dragonfly/codeproject/Dravion'
const appPath = process.argv[2] || path.join(root, 'dist/Dravion-20261127/mac-arm64/Dravion.app')
const evidence = path.join(root, 'docs/reports/assets/2026-11-27-dravion-app-build')
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')

async function main() {
  const temp = mkdtempSync('/private/tmp/dravion-packaged-smoke-')
  const userDataDir = path.join(temp, 'profile')
  const project = path.join(temp, 'code-demo')
  mkdirSync(userDataDir)
  mkdirSync(project)
  const source = 'export function summarizeChanges(files: readonly string[]) {\n  return { count: files.length, files }\n}\n\nexport const summary = summarizeChanges(["src/workspace.ts"])\n'
  const filePath = path.join(project, 'code-review.ts')
  writeFileSync(filePath, source)
  writeFileSync(path.join(project, 'README.md'), '# Dravion Code Demo\n\nA disposable project for packaged application validation.\n')
  execFileSync('git', ['init', '-b', 'main', project], { stdio: 'ignore' })
  execFileSync('git', ['-C', project, 'add', '.'])
  execFileSync('git', ['-C', project, '-c', 'user.name=Dravion Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-m', 'Initialize disposable fixture'], { stdio: 'ignore' })
  const seed = getE2ECompletedOnboardingProfile()
  writeFileSync(path.join(userDataDir, 'orca-data.json'), JSON.stringify({
    ...seed,
    settings: { ...seed.settings, uiLanguage: 'zh', experimentalAppRail: true }
  }))
  const isolation = createElectronHomeIsolation({
    inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'zh_CN.UTF-8' },
    launchEnv: {}, extraEnv: {}, userDataDir
  })
  const record: Record<string, unknown> = { appPath, production: true, realModelCalls: 0, viewport: { width: 1440, height: 960 }, temp }
  const errors: string[] = []
  let app, page, processHandle
  try {
    app = await _electron.launch({
      executablePath: path.join(appPath, 'Contents/MacOS/Dravion'),
      args: ['--password-store=basic', '--use-mock-keychain', '-ApplePersistenceIgnoreState', 'YES'],
      env: { ...isolation.env, ORCA_BACKGROUND_LAUNCH: '1', ORCA_E2E_HEADLESS: '1', NODE_ENV: 'production' },
      timeout: 45_000
    })
    processHandle = app.process()
    record.identity = await app.evaluate(({ app }) => ({ name: app.getName(), version: app.getVersion(), packaged: app.isPackaged, home: app.getPath('home') }))
    assert.equal((record.identity as any).name, 'Dravion')
    assert.equal((record.identity as any).packaged, true)
    assertElectronResolvedIsolatedHome((record.identity as any).home, isolation)
    page = await app.firstWindow({ timeout: 45_000 })
    page.setDefaultTimeout(20_000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize({ width: 1440, height: 960 })
    await page.waitForFunction(() => Boolean(window.api?.repos))
    assert.equal(await page.evaluate(() => typeof window.__store), 'undefined')
    record.testStoreAbsent = true
    const added = await page.evaluate((projectPath) => window.api.repos.add({ path: projectPath }), project)
    assert.ok(!('error' in added), JSON.stringify(added))
    await page.reload()
    await page.locator('[data-worktree-id]').first().click({ timeout: 30_000 })
    await page.getByRole('button', { name: '打开项目', exact: true }).click()
    const frame = page.frameLocator('iframe[title="Orca Code 工作台"]')
    await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 30_000 })
    await frame.getByRole('treeitem').filter({ hasText: 'code-review.ts' }).first().dblclick()
    const editor = frame.locator('.monaco-editor').filter({ has: frame.locator('.view-lines') }).first()
    await expect(editor).toContainText('summarizeChanges')
    record.codeFileOpened = true
    await page.screenshot({ path: path.join(evidence, 'packaged-code-workbench.png') })
    const input = editor.locator('textarea.inputarea, .native-edit-context').first()
    await input.focus()
    await page.keyboard.press('ControlOrMeta+End')
    await page.keyboard.type('\n// Saved from the packaged Dravion app\n')
    await expect(page.getByText('1 个未保存', { exact: true })).toBeVisible()
    await page.keyboard.press('ControlOrMeta+S')
    await expect.poll(() => readFileSync(filePath, 'utf8')).toContain('Saved from the packaged Dravion app')
    await expect(page.getByText('1 个未保存', { exact: true })).toHaveCount(0)
    record.savedToDisk = true
    writeFileSync(filePath, readFileSync(filePath, 'utf8') + '// External change observed\n')
    await expect(editor).toContainText('External change observed', { timeout: 15_000 })
    record.externalChangeObserved = true
    await input.focus()
    await page.keyboard.press('ControlOrMeta+Shift+F')
    const search = frame.getByRole('textbox', { name: /Search: Type Search Term/i })
    await search.fill('summarizeChanges')
    await search.press('Enter')
    await expect(frame.locator('.search-view')).toContainText('code-review.ts')
    record.projectSearch = true
    await page.screenshot({ path: path.join(evidence, 'packaged-code-search.png') })
    record.hidden = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().every((win) => !win.isVisible()))
    assert.equal(record.hidden, true)
    record.pageErrors = errors
    assert.deepEqual(errors, [])
    record.passed = true
  } catch (error) {
    record.passed = false
    record.error = error instanceof Error ? error.stack : String(error)
    if (page) {
      writeFileSync(path.join(evidence, 'verification/failure-snapshot.txt'), await page.locator('body').ariaSnapshot())
      await page.screenshot({ path: path.join(evidence, 'failure.png') })
    }
    throw error
  } finally {
    if (app) await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: userDataDir })
    record.processExited = processHandle ? processHandle.exitCode !== null || processHandle.signalCode !== null : true
    rmSync(temp, { recursive: true, force: true })
    record.profileRemoved = true
    writeFileSync(path.join(evidence, 'verification/packaged-smoke.json'), JSON.stringify(record, null, 2) + '\n')
  }
  assert.equal(record.processExited, true)
  console.log(JSON.stringify(record, null, 2))
}
const keepAlive = setInterval(() => {}, 1_000)
main().catch((error) => { console.error(error); process.exitCode = 1 }).finally(() => clearInterval(keepAlive))
