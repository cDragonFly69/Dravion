import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { createFullCodeFixture } from './full-code-fixture'
import { verifyFullCodeActions } from './full-code-workbench-actions'
import { observeCodeProcesses, remainingCodeProcesses } from './full-code-process-evidence'
import { getElectronProcessForE2E } from '../../e2e/desktop/electron-fixtures/electron-process-handle'
import { DEFAULT_LOCAL_TAVRO_PROFILE_ID } from '../../../src/shared/tavro-profiles/tavro-profiles'
import {
  createElectronHomeIsolation,
  assertElectronResolvedIsolatedHome
} from '../../e2e/desktop/electron-fixtures/electron-home-isolation'
import {
  closeElectronAppForE2E,
  waitForExit
} from '../../e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = process.cwd()
const [appPath, evidence] = process.argv.slice(2)
const developmentRoot = path.resolve(process.argv[4] ?? root)
assert.ok(
  appPath && evidence,
  'Pass a packaged .app path (or --development) and evidence directory.'
)
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')

async function main() {
  const fixture = createFullCodeFixture(evidence)
  const { temp, userDataDir, project, vsix, filePath } = fixture
  const isolation = createElectronHomeIsolation({
    inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'en_US.UTF-8' },
    launchEnv: {},
    extraEnv: {},
    userDataDir
  })
  const development = appPath === '--development'
  const runtime = development
    ? path.join(root, '.dravion/code-server-runtime')
    : path.join(appPath, 'Contents/Resources/code-server-runtime')
  const profileKey = createHash('sha256')
    .update(`local\0${realpathSync(project)}`)
    .digest('hex')
  const codeProfile = path.join(
    userDataDir,
    'profiles',
    DEFAULT_LOCAL_TAVRO_PROFILE_ID,
    'code-workbench',
    profileKey
  )
  const extensions = path.join(codeProfile, 'extensions')
  mkdirSync(extensions, { recursive: true })
  const checks: string[] = []
  const record: Record<string, unknown> = {
    appPath,
    development,
    fixture: 'disposable Git repository',
    checks
  }
  const errors: string[] = []
  const diagnostics: string[] = []
  let app, page, processHandle
  try {
    writeFileSync(path.join(temp, 'verification-code-server.yaml'), '{}\n')
    const install = execFileSync(
      path.join(runtime, 'lib/node'),
      [
        path.join(runtime, 'out/node/entry.js'),
        '--install-extension',
        vsix,
        '--extensions-dir',
        extensions,
        '--user-data-dir',
        path.join(codeProfile, 'user-data'),
        '--config',
        path.join(temp, 'verification-code-server.yaml')
      ],
      { env: { ...isolation.env, PATH: process.env.PATH }, encoding: 'utf8', timeout: 60_000 }
    )
    writeFileSync(path.join(evidence, 'verification/extension-install.txt'), install)
    app = await _electron.launch({
      executablePath: development
        ? path.join(root, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron')
        : path.join(appPath, 'Contents/MacOS/Dravion'),
      args: [
        ...(development ? [developmentRoot] : []),
        '--password-store=basic',
        '--use-mock-keychain',
        '-ApplePersistenceIgnoreState',
        'YES'
      ],
      env: {
        ...isolation.env,
        TAVRO_BACKGROUND_LAUNCH: '1',
        TAVRO_E2E_HEADLESS: '1',
        NODE_ENV: 'production'
      },
      timeout: 45_000
    })
    processHandle = getElectronProcessForE2E(app)
    processHandle.stderr?.on('data', (chunk) => diagnostics.push(String(chunk).slice(-8_192)))
    const identity = await app.evaluate(({ app }) => ({
      name: app.getName(),
      version: app.getVersion(),
      packaged: app.isPackaged,
      home: app.getPath('home')
    }))
    record.identity = identity
    assertElectronResolvedIsolatedHome(identity.home, isolation)
    page = await app.firstWindow({ timeout: 45_000 })
    page.setDefaultTimeout(20_000)
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') {
        diagnostics.push(message.text())
      }
    })
    page.on('requestfailed', (request) => {
      const target = new URL(request.url())
      diagnostics.push(`${request.failure()?.errorText}: ${target.origin}${target.pathname}`)
    })
    await page.setViewportSize({ width: 1440, height: 960 })
    await page.waitForFunction(() => Boolean(window.api?.repos))
    const added = await page.evaluate(
      (projectPath) => window.api.repos.add({ path: projectPath }),
      project
    )
    assert.ok(!('error' in added), JSON.stringify(added))
    await page.reload()
    await page.locator('[data-worktree-id]').filter({ hasText: 'main' }).first().click()
    await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
    const surface = page.locator('[data-code-mode]')
    const frame = page.frameLocator('iframe[title="Dravion Code 工作台"]')
    await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60_000 })
    await expect(surface.getByRole('button', { name: '刷新', exact: true })).toBeEnabled({
      timeout: 45_000
    })
    await expect(surface.locator('[data-code-project-root]')).toHaveText(project)
    const frameUrl = await page.locator('iframe[title="Dravion Code 工作台"]').getAttribute('src')
    const focusEmulation = await page.context().newCDPSession(page)
    await focusEmulation.send('Emulation.setFocusEmulationEnabled', { enabled: true })
    const codeFrame = page.frames().find((child) => child.url() === frameUrl)
    assert.ok(codeFrame)
    const frameFocusEmulation = await page.context().newCDPSession(codeFrame)
    await frameFocusEmulation.send('Emulation.setFocusEmulationEnabled', { enabled: true })
    assert.match(frameUrl ?? '', /^http:\/\/127\.0\.0\.1:\d+\//)
    assert.equal(new URL(frameUrl).username, '')
    assert.equal(new URL(frameUrl).password, '')
    checks.push('Authenticated full workbench and Node extension bridge ready')
    writeFileSync(
      path.join(evidence, 'verification/workbench-aria.txt'),
      await frame.locator('body').ariaSnapshot()
    )
    await page.screenshot({ path: path.join(evidence, 'full-workbench.png') })
    const finalProject = await verifyFullCodeActions({
      page,
      frame,
      surface,
      project,
      folder: fixture.folder,
      filePath,
      frameUrl,
      evidence,
      checks,
      expect
    })
    record.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
    assert.equal(record.hidden, true)
    assert.deepEqual(errors, [])
    const observed = observeCodeProcesses(finalProject)
    assert.ok(observed.length > 1, 'Observe the real Code server and its descendants before exit.')
    record.codeProcesses = observed
    const closing = app.close()
    assert.equal(await waitForExit(processHandle, 15_000), true, 'Normal app exit timed out.')
    await expect.poll(() => remainingCodeProcesses(observed), { timeout: 15_000 }).toEqual([])
    checks.push(
      'Normal app exit stopped the Code server, extension host and observed PTY descendants'
    )
    record.remainingCodeProcesses = []
    await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: userDataDir })
    await closing
    record.passed = true
  } catch (error) {
    record.passed = false
    record.error = error instanceof Error ? error.stack : String(error)
    if (page && !page.isClosed()) {
      writeFileSync(
        path.join(evidence, 'verification/failure-aria.txt'),
        await page.locator('body').ariaSnapshot()
      )
      await page.screenshot({ path: path.join(evidence, 'failure.png') })
      for (const [index, child] of page.frames().entries()) {
        writeFileSync(
          path.join(evidence, `verification/failure-frame-${index}.txt`),
          await child.locator('body').ariaSnapshot()
        )
      }
      record.frames = page.frames().map((child) => ({ url: child.url(), name: child.name() }))
      record.iframe = await page.locator('[data-code-mode] iframe').getAttribute('src')
    }
    throw error
  } finally {
    record.pageErrors = errors
    record.diagnostics = diagnostics.map((message) =>
      message.replace(/([?&]reconnectionToken=)[^&\s'"]+/g, '$1[redacted]')
    )
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: userDataDir })
    }
    record.processExited =
      !processHandle || processHandle.exitCode !== null || processHandle.signalCode !== null
    rmSync(temp, { recursive: true, force: true })
    record.profileRemoved = true
    writeFileSync(
      path.join(evidence, 'verification/full-workbench.json'),
      `${JSON.stringify(record, null, 2)}\n`
    )
  }
  assert.equal(record.processExited, true)
  console.log(
    JSON.stringify(
      {
        appPath,
        passed: record.passed,
        checks,
        hidden: record.hidden,
        processExited: record.processExited,
        profileRemoved: record.profileRemoved
      },
      null,
      2
    )
  )
}

const keepAlive = setInterval(() => {}, 1_000)
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
