import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { createCodeThemeFixture } from '../2026-11-28-code-themes-conversations/code-theme-fixture'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime'
import { createNativeCodeActions } from '../2026-11-28-code-themes-conversations/code-theme-native'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes'
import { assertElectronResolvedIsolatedHome } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import {
  getElectronIsolatedKeychainArgs,
  getOrcaElectronLaunchArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import { DEFAULT_LOCAL_ORCA_PROFILE_ID } from '../../../../src/shared/orca-profiles/orca-profiles'
import {
  pins,
  seedDefaultArchives,
  seedPreviousDefaults,
  inspectInstalledDefaults,
  verifyCodexPanel,
  saveDefaultFailure
} from './default-extension-fixture'

const root = process.cwd()
const build = path.resolve(process.argv[2] ?? 'out')
const evidence = path.resolve(process.argv[3])
const target = pins.at(-1)!
const EXTENSION = target.id
const upgrade = process.argv.includes('--upgrade')
const archives = process.argv.slice(4).filter((argument) => argument !== '--upgrade')
const viewport = { width: 1440, height: 960 }

async function main() {
  assert.equal(existsSync(evidence), false, 'Use a new evidence directory')
  mkdirSync(evidence, { recursive: true })
  const temporary = mkdtempSync('/private/tmp/dravion-code-theme-defaults-')
  const fixture = createCodeThemeFixture(root, build, temporary)
  const cache = path.join(
    fixture.profile,
    'profiles',
    DEFAULT_LOCAL_ORCA_PROFILE_ID,
    'code-extension-downloads'
  )
  const seeded = seedDefaultArchives(cache, archives)
  const tracker = createOwnedProcessTracker(temporary)
  const record: { passed: boolean; checks: string[]; errors: string[]; [key: string]: unknown } = {
    passed: false,
    build,
    viewport,
    checks: [],
    errors: [],
    realModelRequests: 0,
    seededVerifiedArchives: seeded,
    scenario: upgrade ? 'existing-defaults-upgrade' : 'fresh-profile',
    boundary:
      'Real hidden Electron and official Open VSX download; isolated HOME/profile, no login or model requests.'
  }
  let app: ElectronApplication | undefined
  let page: Page | undefined
  let success = false
  const capture = async (label: string, action: () => Promise<unknown>) => {
    try {
      await action()
    } catch (error) {
      record.errors.push(`${label}: ${String(error)}`)
    }
  }
  const close = async () => {
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: fixture.profile })
    }
  }
  const onStop = () => {
    void capture('interrupted cleanup', close)
  }
  process.once('SIGTERM', onStop)
  process.once('SIGINT', onStop)
  const deadline = setTimeout(onStop, 1_500_000)
  const launch = async () => {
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
      timeout: 45_000
    })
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
    page = await app.firstWindow({ timeout: 30_000 })
    page.setDefaultTimeout(15_000)
    page.on('pageerror', (error) => record.errors.push(error.message))
    await page.setViewportSize(viewport)
    return page
  }
  try {
    page = await launch()
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    await createCodeThemeRuntime(page, temporary, evidence)
    const project = path.join(temporary, 'picker-fixture-project')
    const key = createHash('sha256')
      .update(`local\0${realpathSync(project)}`)
      .digest('hex')
    const profile = path.join(
      fixture.profile,
      'profiles',
      DEFAULT_LOCAL_ORCA_PROFILE_ID,
      'code-workbench',
      key
    )
    const ledger = path.join(profile, 'default-extensions.json')
    const extensions = path.join(profile, 'extensions')
    const cli = (args: string[]) =>
      execFileSync(
        path.join(fixture.runtime, 'lib/node'),
        [
          path.join(fixture.runtime, 'out/node/entry.js'),
          '--config',
          path.join(profile, 'config.yaml'),
          '--user-data-dir',
          path.join(profile, 'user-data'),
          '--extensions-dir',
          extensions,
          ...args
        ],
        { env: fixture.env, encoding: 'utf8', timeout: 120_000 }
      )
    if (upgrade) {
      record.beforeUpgrade = seedPreviousDefaults(profile, cache, cli)
    }
    const observe = async () =>
      page!.evaluate(() => {
        const target = window as unknown as { extensionStates: unknown[]; codeSessionId?: string }
        target.extensionStates = []
        window.api.codeServer!.onStateChanged((state) => {
          target.codeSessionId = state.sessionId
          if (state.defaultExtensions) {
            target.extensionStates.push(state.defaultExtensions)
          }
        })
      })
    let actions = createNativeCodeActions(page)
    const closeCode = async () => {
      await close()
      app = undefined
    }
    const openRestartedCode = async () => {
      page = await launch()
      await page
        .locator('[data-worktree-id]')
        .filter({ hasText: 'picker-fixture-project' })
        .first()
        .click()
      actions = createNativeCodeActions(page)
      await observe()
      await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
    }
    const reopen = async () => {
      await closeCode()
      await openRestartedCode()
    }
    await observe()
    await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
    await expect(page.locator('[data-code-default-extensions="installing"]')).toBeVisible({
      timeout: 20_000
    })
    await page.screenshot({ path: path.join(evidence, '01-automatic-install.png') })
    await expect(actions.frame.locator('.monaco-workbench')).toBeVisible({ timeout: 45_000 })
    await actions.ready()
    record.checks.push('Code editor opens without waiting for the default extension download')
    record.editorReadyStates = await page.evaluate(() =>
      (window as unknown as { extensionStates: unknown[] }).extensionStates.slice(-1)
    )
    await page.screenshot({ path: path.join(evidence, '01-editor-during-setup.png') })
    await expect(page.locator('[data-code-default-extensions]')).toHaveCount(0, {
      timeout: 1_200_000
    })
    const installed = cli(['--list-extensions', '--show-versions'])
    record.installedList = installed
    record.installed = inspectInstalledDefaults(extensions, installed)
    assert.deepEqual(JSON.parse(readFileSync(ledger, 'utf8')), {
      version: 1,
      completed: pins.map((pin) => pin.id)
    })
    await actions.browseThemes()
    await actions.searchThemes('@installed')
    for (const pin of pins) {
      await expect(
        actions.frame.getByRole('listitem').filter({ hasText: pin.name }).first()
      ).toBeVisible()
    }
    await page.screenshot({ path: path.join(evidence, '02-installed-extension.png') })
    record.checks.push(
      `${upgrade ? 'Existing Claude setup adds Codex' : 'Fresh profile installs all defaults'} without clicking Install; optional Codex Audio is not installed`
    )
    record.automaticStates = await page.evaluate(
      () => (window as unknown as { extensionStates: unknown[] }).extensionStates
    )
    if (pins.some((pin) => pin.id === 'openai.chatgpt')) {
      record.codexPanel = await verifyCodexPanel(page, evidence)
      record.checks.push('Official Codex extension activates and renders its sign-in panel')
    }

    writeFileSync(ledger, '{"version":99,"completed":[]}')
    await reopen()
    await actions.ready()
    await expect(page.getByRole('button', { name: '重试安装', exact: true })).toBeVisible()
    await expect(actions.frame.locator('.monaco-workbench')).toBeVisible()
    await page.screenshot({ path: path.join(evidence, '03-explicit-error-editor-available.png') })
    writeFileSync(ledger, '{"version":1,"completed":[]}')
    await page.getByRole('button', { name: '重试安装', exact: true }).click()
    await expect(page.locator('[data-code-default-extensions]')).toHaveCount(0, { timeout: 30_000 })
    assert.deepEqual(JSON.parse(readFileSync(ledger, 'utf8')), {
      version: 1,
      completed: pins.map((pin) => pin.id)
    })
    record.checks.push(
      'Invalid installation record displays an error while editor stays ready; Retry repairs setup using the installed version'
    )

    await closeCode()
    record.uninstall = cli(['--uninstall-extension', EXTENSION])
    await openRestartedCode()
    await actions.ready()
    assert.equal(cli(['--list-extensions', '--show-versions']).includes(EXTENSION), false)
    const restartStates = await page.evaluate(
      () => (window as unknown as { extensionStates: { phase: string }[] }).extensionStates
    )
    assert.ok(restartStates.some((state) => state.phase === 'ready'))
    assert.equal(
      restartStates.some((state) => state.phase === 'installing'),
      false
    )
    record.restartStates = restartStates
    record.checks.push(
      'Successful setup record survives Code restart; an explicitly uninstalled default stays removed'
    )
    await page.screenshot({ path: path.join(evidence, '04-uninstall-preserved.png') })
    record.hiddenAtEnd = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
    assert.equal(record.hiddenAtEnd, true)
    success = true
  } catch (error) {
    record.failure = error instanceof Error ? error.stack : String(error)
    if (page) {
      await capture('failure UI', () => saveDefaultFailure(page!, evidence))
    }
    throw error
  } finally {
    await capture('close', close)
    await capture('owned process cleanup', async () => {
      record.processCleanup = await tracker.cleanup(fixture.profile)
    })
    rmSync(temporary, { recursive: true, force: true })
    record.profileRemoved = !existsSync(temporary)
    record.passed = success && record.errors.length === 0 && record.profileRemoved === true
    writeFileSync(path.join(evidence, 'result.json'), `${JSON.stringify(record, null, 2)}\n`)
    clearTimeout(deadline)
    process.off('SIGTERM', onStop)
    process.off('SIGINT', onStop)
  }
  assert.equal(record.passed, true, JSON.stringify(record))
  console.log(JSON.stringify({ passed: true, checks: record.checks, evidence }))
}

const keepAlive = setInterval(() => {}, 1_000)
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
