import assert from 'node:assert/strict'
import type { ChildProcess } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { assertElectronResolvedIsolatedHome } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import {
  getElectronIsolatedKeychainArgs,
  getOrcaElectronLaunchArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { getElectronProcessForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-handle'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import {
  createPickerElectronFixture,
  PICKER_CLI_FIXTURES,
  PICKER_FIXTURE_COUNTS
} from './picker-electron-fixture'
import { readPickerProviderReports } from './picker-electron-runtime'
import { verifyPickerScenario } from './picker-electron-scenario'

const root = process.cwd()
const [buildArgument, evidenceArgument] = process.argv.slice(2)
assert.ok(
  buildArgument && evidenceArgument,
  'Usage: verify-picker-electron.ts <buildDir|.app> <evidenceDir>'
)
const build = path.resolve(buildArgument)
const evidence = path.resolve(evidenceArgument)
const resultPath = path.join(evidence, 'picker-electron-result.json')
assert.equal(existsSync(resultPath), false, `Refusing to overwrite evidence: ${resultPath}`)
const VIEWPORT = { width: 1440, height: 900 }
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')

async function main() {
  mkdirSync(evidence, { recursive: true })
  const temporary = mkdtempSync('/private/tmp/dravion-picker-electron-')
  const record: Record<string, unknown> = {
    startedAt: new Date().toISOString(),
    build,
    viewport: VIEWPORT,
    passed: false,
    evidenceBoundary:
      'Real hidden Electron, renderer, RPC, journal and persistence; synthetic CCS database and local scripted CLIs only. No real model or account connectivity is tested.',
    realModelRequests: 0,
    plannedSyntheticHistoryTurns: 1,
    fixtureSources: PICKER_FIXTURE_COUNTS,
    sources: Object.fromEntries(
      [
        ...[
          'verify-picker-electron.ts',
          'picker-electron-fixture.ts',
          'picker-electron-runtime.ts',
          'picker-electron-scenario.ts'
        ].map((file) => `docs/reports/assets/2026-11-28-model-picker-repair/${file}`),
        ...Object.values(PICKER_CLI_FIXTURES)
      ].map((file) => [file, sha(readFileSync(path.join(root, file)))])
    )
  }
  const checks: string[] = []
  const pageErrors: string[] = []
  const diagnostics: { step: string; error: string }[] = []
  let app: ElectronApplication | undefined
  let page: Page | undefined
  let processHandle: ChildProcess | undefined
  let fixture: ReturnType<typeof createPickerElectronFixture> | undefined
  let sourceSessionId: string | undefined
  let failure: unknown
  let completed = false
  let stopRequested: Error | undefined
  let closing: Promise<void> | undefined
  const capture = async (step: string, action: () => Promise<unknown>) => {
    try {
      await action()
    } catch (error) {
      diagnostics.push({ step, error: String(error) })
    }
  }
  const close = (): Promise<void> => {
    if (!app) {
      return Promise.resolve()
    }
    closing ??= closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: fixture?.profile })
    return closing
  }
  const requestStop = (reason: string) => {
    stopRequested ??= new Error(reason)
    void capture('interruption cleanup', close)
  }
  const terminate = () => requestStop('Received SIGTERM')
  const interrupt = () => requestStop('Received SIGINT')
  const reject = (reason: unknown) => {
    diagnostics.push({ step: 'unhandled launch rejection', error: String(reason) })
    requestStop(`Unhandled rejection: ${String(reason)}`)
  }
  process.once('SIGTERM', terminate)
  process.once('SIGINT', interrupt)
  process.on('unhandledRejection', reject)
  const deadline = setTimeout(
    () => requestStop('Hidden Electron verification exceeded 240 seconds'),
    240_000
  )
  try {
    fixture = createPickerElectronFixture(root, build, temporary)
    record.packaged = fixture.packaged
    app = await _electron.launch({
      ...(fixture.packaged ? { executablePath: path.join(build, 'Contents/MacOS/Dravion') } : {}),
      args: fixture.packaged
        ? [...getElectronIsolatedKeychainArgs(), '-ApplePersistenceIgnoreState', 'YES']
        : getOrcaElectronLaunchArgs(path.join(fixture.application, 'out/main/index.js'), false),
      env: {
        ...fixture.env,
        ORCA_BACKGROUND_LAUNCH: '1',
        ORCA_E2E_HEADLESS: '1',
        NODE_ENV: 'development'
      },
      timeout: 45_000
    })
    processHandle = getElectronProcessForE2E(app)
    if (stopRequested) {
      throw stopRequested
    }
    const identity = await app.evaluate(({ app }) => ({
      name: app.getName(),
      version: app.getVersion(),
      packaged: app.isPackaged,
      home: app.getPath('home')
    }))
    assertElectronResolvedIsolatedHome(identity.home, fixture.isolation)
    assert.equal(identity.packaged, fixture.packaged)
    record.identity = identity
    page = await app.firstWindow({ timeout: 30_000 })
    page.setDefaultTimeout(20_000)
    page.on('pageerror', (error) => pageErrors.push(error.message))
    await page.setViewportSize(VIEWPORT)
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    assert.equal(await page.evaluate(() => Object.hasOwn(window, '__store')), false)
    record.hiddenAtStart = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
    assert.equal(record.hiddenAtStart, true)
    const scenario = await verifyPickerScenario(page, temporary, evidence, fixture, record, checks)
    sourceSessionId = scenario.sourceSessionId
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
      await capture('failure DOM', async () => {
        writeFileSync(
          path.join(evidence, 'picker-failure-aria.txt'),
          await failedPage.locator('body').ariaSnapshot()
        )
      })
      await capture('failure screenshot', () =>
        failedPage.screenshot({ path: path.join(evidence, 'picker-failure.png') })
      )
    }
  } finally {
    if (app) {
      await capture('close isolated Electron and daemons', close)
    }
    record.processExited =
      !processHandle || processHandle.exitCode !== null || processHandle.signalCode !== null
    if (fixture && existsSync(fixture.reports)) {
      const reports = fixture.reports
      await capture('final provider reports', async () => {
        const written = readPickerProviderReports(reports)
        record.providerReports = written
        if (completed) {
          const sourceTurns = written
            .filter((report) => report.sessionId === sourceSessionId)
            .reduce((total, report) => total + report.turnInputs.length, 0)
          assert.equal(sourceTurns, 1)
          for (const report of written) {
            assert.equal(report.userMessages.length, 0, 'Claude must receive no message')
            if (report.sessionId !== sourceSessionId) {
              assert.equal(report.turnInputs.length, 0)
            }
          }
          record.observedSyntheticHistoryTurns = sourceTurns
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
    record.completedAt = new Date().toISOString()
    record.passed =
      completed &&
      !stopRequested &&
      record.processExited === true &&
      record.profileRemoved === true &&
      diagnostics.length === 0
    clearTimeout(deadline)
    process.off('SIGTERM', terminate)
    process.off('SIGINT', interrupt)
    process.off('unhandledRejection', reject)
    writeFileSync(resultPath, `${JSON.stringify(record, null, 2)}\n`, { flag: 'wx' })
  }
  if (failure) {
    throw failure
  }
  assert.equal(record.passed, true, JSON.stringify(record))
  console.log(JSON.stringify({ passed: record.passed, checks, evidence: resultPath }, null, 2))
}

const keepAlive = setInterval(() => {}, 1_000)
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
