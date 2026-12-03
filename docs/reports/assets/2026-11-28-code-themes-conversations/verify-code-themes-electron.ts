import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { assertElectronResolvedIsolatedHome } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import {
  getElectronIsolatedKeychainArgs,
  getOrcaElectronLaunchArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import { readPickerProviderReports } from '../2026-11-28-model-picker-repair/picker-electron-runtime'
import { createCodeThemeFixture } from './code-theme-fixture'
import { createOwnedProcessTracker } from './code-theme-processes'
import { verifyCodeThemeScenario } from './code-theme-scenario'
import { verifyOnlineTheme } from './code-theme-online'

const [buildArgument, evidenceArgument, option] = process.argv.slice(2)
assert.ok(
  buildArgument && evidenceArgument,
  'Usage: verify-code-themes-electron.ts <buildDir|.app> <newEvidenceDir> [--online-theme]'
)
assert.ok(option === undefined || option === '--online-theme', 'Unknown verification option')
const onlineTheme = option === '--online-theme'
const root = process.cwd()
const build = path.resolve(buildArgument)
const evidence = path.resolve(evidenceArgument)
assert.equal(existsSync(evidence), false, `Refusing to reuse evidence directory: ${evidence}`)
const VIEWPORT = { width: 1440, height: 960 }

async function main() {
  mkdirSync(evidence, { recursive: true })
  const temporary = mkdtempSync('/private/tmp/dravion-code-theme-')
  const tracker = createOwnedProcessTracker(temporary)
  const checks: string[] = []
  const pageErrors: string[] = []
  const diagnostics: { step: string; error: string }[] = []
  const record: Record<string, unknown> = {
    startedAt: new Date().toISOString(),
    build,
    viewport: VIEWPORT,
    passed: false,
    evidenceBoundary:
      'Hidden real Electron, production RPC/journal, local Code and offline synthetic VSIX. Scripted CLI responses and test-process file writes; no real model/account. A marketplace download occurs only with explicit --online-theme.',
    onlineThemeRequested: onlineTheme,
    realModelRequests: 0,
    remoteHostsVerified: false,
    crossProjectIsolationVerified: false,
    sources: Object.fromEntries(
      [
        'verify-code-themes-electron.ts',
        'code-theme-fixture.ts',
        'code-theme-processes.ts',
        'code-theme-scenario.ts',
        'code-theme-conversations.ts',
        'code-theme-native.ts',
        'code-theme-runtime.ts',
        'code-theme-online.ts'
      ].map((file) => [
        file,
        createHash('sha256')
          .update(readFileSync(path.join(import.meta.dirname, file)))
          .digest('hex')
      ])
    )
  }
  let app: ElectronApplication | undefined
  let page: Page | undefined
  let fixture: ReturnType<typeof createCodeThemeFixture> | undefined
  let scenario: Awaited<ReturnType<typeof verifyCodeThemeScenario>> | undefined
  let completed = false
  let failure: unknown
  let stopRequested: Error | undefined
  let closing: Promise<void> | undefined
  const capture = async (step: string, action: () => Promise<unknown>) => {
    try {
      await action()
    } catch (error) {
      diagnostics.push({ step, error: String(error) })
    }
  }
  const close = () => {
    if (!app) {
      return Promise.resolve()
    }
    closing ??= closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: fixture?.profile })
    return closing
  }
  const stop = (reason: string) => {
    stopRequested ??= new Error(reason)
    void capture('interruption cleanup', async () => {
      await close()
      if (!app) {
        await tracker.cleanup(path.join(temporary, 'profile'))
      }
    })
  }
  const terminate = () => stop('Received SIGTERM')
  const interrupt = () => stop('Received SIGINT')
  const rejection = (reason: unknown) => stop(`Unhandled rejection: ${String(reason)}`)
  process.once('SIGTERM', terminate)
  process.once('SIGINT', interrupt)
  process.on('unhandledRejection', rejection)
  const deadline = setTimeout(
    () => stop('Hidden Electron verification exceeded its deadline'),
    onlineTheme ? 540_000 : 360_000
  )
  try {
    fixture = createCodeThemeFixture(root, build, temporary)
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
    if (stopRequested) {
      throw stopRequested
    }
    tracker.observe()
    const identity = await app.evaluate(({ app, BrowserWindow }) => ({
      name: app.getName(),
      version: app.getVersion(),
      packaged: app.isPackaged,
      home: app.getPath('home'),
      hidden: BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    }))
    record.identity = identity
    assertElectronResolvedIsolatedHome(identity.home, fixture.isolation)
    assert.equal(identity.packaged, fixture.packaged)
    assert.equal(identity.hidden, true)
    page = await app.firstWindow({ timeout: 30_000 })
    page.setDefaultTimeout(20_000)
    page.on('pageerror', (error) => pageErrors.push(error.message))
    await page.setViewportSize(VIEWPORT)
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    assert.equal(await page.evaluate(() => Object.hasOwn(window, '__store')), false)
    scenario = await verifyCodeThemeScenario(page, fixture, evidence, record, checks)
    record.offlineScenarioPassed = true
    if (onlineTheme) {
      record.onlineTheme = await verifyOnlineTheme(
        page,
        scenario.themeProfile,
        scenario.themeSettings,
        evidence
      )
      checks.push(
        'Explicit online scenario downloaded One Dark Pro through the native Extensions view and selected it'
      )
    }
    record.hiddenAtEnd = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
    assert.equal(record.hiddenAtEnd, true)
    assert.deepEqual(pageErrors, [])
    completed = true
  } catch (error) {
    failure = error
    record.failure = error instanceof Error ? error.stack : String(error)
    if (page && !page.isClosed()) {
      const failedPage = page
      await capture('failure DOM', async () =>
        writeFileSync(
          path.join(evidence, 'failure-aria.txt'),
          await failedPage.locator('body').ariaSnapshot()
        )
      )
      await capture('failure screenshot', () =>
        failedPage.screenshot({ path: path.join(evidence, 'failure.png') })
      )
      await capture('failure tab identities', async () => {
        record.failureTabIdentities = await failedPage
          .locator('[data-tab-id], [data-structured-agent-session-overlay-tab-id]')
          .evaluateAll((elements) =>
            elements.map((element) => ({
              tabId: element.getAttribute('data-tab-id'),
              paneId: element.getAttribute('data-structured-agent-session-overlay-tab-id'),
              active: element.getAttribute('data-active')
            }))
          )
      })
      for (const [index, frame] of failedPage.frames().entries()) {
        if (frame !== failedPage.mainFrame()) {
          await capture(`failure frame ${index}`, async () =>
            writeFileSync(
              path.join(evidence, `failure-frame-${index}.txt`),
              await frame.locator('body').ariaSnapshot()
            )
          )
        }
      }
    }
  } finally {
    await capture('close Electron', close)
    await capture('cleanup even after launch rejection', async () => {
      record.processCleanup = await tracker.cleanup(path.join(temporary, 'profile'))
      record.processExited = true
    })
    if (fixture && existsSync(fixture.reports)) {
      const reports = fixture.reports
      await capture('provider reports', async () => {
        const written = readPickerProviderReports(reports)
        record.providerReports = written
        if (completed && scenario) {
          const verified = scenario
          const turns = written
            .filter((report) => report.sessionId === verified.sourceSessionId)
            .reduce((sum, report) => sum + report.turnInputs.length, 0)
          assert.equal(turns, scenario.plannedTurns)
          for (const report of written) {
            assert.equal(report.userMessages.length, 0)
            if (report.sessionId !== scenario.sourceSessionId) {
              assert.equal(report.turnInputs.length, 0)
            }
          }
          record.observedSyntheticTurns = turns
        }
      })
    }
    await capture('remove disposable profile', async () =>
      rmSync(temporary, { recursive: true, force: true })
    )
    record.profileRemoved = !existsSync(temporary)
    record.pageErrors = pageErrors
    record.diagnostics = diagnostics
    record.interruption = stopRequested?.message ?? null
    record.checks = checks
    record.scenarioComplete = scenario?.completeScenario ?? false
    record.completedAt = new Date().toISOString()
    record.passed =
      completed &&
      scenario?.completeScenario === true &&
      !stopRequested &&
      record.processExited === true &&
      record.profileRemoved === true &&
      diagnostics.length === 0
    clearTimeout(deadline)
    process.off('SIGTERM', terminate)
    process.off('SIGINT', interrupt)
    process.off('unhandledRejection', rejection)
    writeFileSync(
      path.join(evidence, 'code-themes-electron-result.json'),
      `${JSON.stringify(record, null, 2)}\n`,
      { flag: 'wx' }
    )
  }
  if (failure) {
    throw failure
  }
  assert.equal(record.passed, true, JSON.stringify(record))
  console.log(
    JSON.stringify(
      { passed: record.passed, scenarioComplete: record.scenarioComplete, evidence },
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
