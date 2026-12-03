import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { ensureFixtureServer, stopFixtureServer } from '../../../../config/scripts/component-fixtures/fixture-server-client.mjs'

const evidence = import.meta.dirname
const receipt = { passed: false, synthetic: true, viewport: { width: 1616, height: 780 }, checks: [], errors: [], browserClosed: false, serverStopped: false }
let browser
let server
try {
  server = await ensureFixtureServer()
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({ viewport: receipt.viewport, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', reducedMotion: 'reduce', serviceWorkers: 'block' })
  page.setDefaultTimeout(15_000)
  page.on('pageerror', error => receipt.errors.push(error.message))
  await page.clock.setFixedTime(new Date('2026-12-03T04:32:00.000Z'))
  await page.route('**/*', route => new URL(route.request().url()).origin === server.url ? route.continue() : route.abort())
  await page.goto(server.url + '/fixtures.html?worker=1')
  await page.waitForFunction(() => Boolean(window.__tavroComponentFixtureHost))
  await page.evaluate(() => window.__tavroComponentFixtureHost.render('stats/t3-code/T3UsageModal:hourlyOverview', 'light'))
  await page.waitForFunction(() => document.documentElement.dataset.fixtureState === 'ready')
  await page.evaluate(async () => {
    const { useAppStore } = await import('/src/store/index.ts')
    const { createUsageProviderSlice } = await import('/src/store/slices/usage/usage-provider-slice.ts')
    const state = useAppStore.getState()
    const scanState = { ...state.codexUsageScanState, isScanning: false }
    const snapshot = {
      scanState, summary: state.codexUsageSummary, daily: state.codexUsageDaily,
      hourly: state.codexUsageHourly, window: state.codexUsageWindow,
      modelBreakdown: state.codexUsageModelBreakdown, projectBreakdown: [], recentSessions: []
    }
    let release
    const scanned = new Promise(resolve => { release = resolve })
    const probe = window.__usageRefreshProbe = { refreshCalls: 0, snapshotCalls: 0, forces: [], release, until: null }
    const slice = createUsageProviderSlice({
      prefix: 'codex', name: 'Codex', initialScope: 'all', initialRange: '24h',
      hasCachedData: () => true,
      getApi: () => ({
        getScanState: async () => scanState,
        getSnapshot: async (args) => {
          probe.snapshotCalls++
          probe.until = args.untilTime
          return { ...snapshot, window: { ...snapshot.window, untilTime: args.untilTime } }
        },
        setEnabled: async () => scanState,
        refresh: async (args) => {
          probe.refreshCalls++
          probe.forces.push(args.force)
          await scanned
          return scanState
        }
      })
    })(useAppStore.setState, useAppStore.getState, useAppStore)
    const values = Object.fromEntries(Object.keys(slice).filter(key => typeof slice[key] !== 'function').map(key => [key, state[key]]))
    useAppStore.setState({
      ...slice, ...values, observeCodexUsage: state.observeCodexUsage,
      codexUsageUntilTime: '2026-12-03T04:32:00.000Z',
      claudeUsageScanState: { ...state.claudeUsageScanState, enabled: false, isScanning: false },
      openCodeUsageScanState: { ...state.openCodeUsageScanState, enabled: false, isScanning: false },
      museUsageScanState: { ...state.museUsageScanState, enabled: false, isScanning: false }
    })
  })
  const refresh = page.getByRole('button', { name: '刷新用量', exact: true })
  await refresh.click()
  await page.waitForFunction(() => window.__usageRefreshProbe.refreshCalls === 1)
  assert.equal(await refresh.getAttribute('aria-busy'), 'true')
  assert.equal(await refresh.isDisabled(), true)
  assert.equal(await page.locator('svg[viewBox="0 0 960 260"]').count(), 1)
  await page.screenshot({ path: join(evidence, 'refresh-in-progress.png'), animations: 'disabled' })
  await page.evaluate(() => window.__usageRefreshProbe.release())
  await page.waitForFunction(() => document.querySelector('[data-slot="t3-usage-modal"] button[aria-busy]')?.getAttribute('aria-busy') === 'false')
  const probe = await page.evaluate(() => {
    const { release, ...counts } = window.__usageRefreshProbe
    return counts
  })
  assert.deepEqual(probe, { refreshCalls: 1, snapshotCalls: 1, forces: [true], until: '2026-12-03T04:32:00.000Z' })
  assert.equal(await refresh.isDisabled(), false)
  receipt.checks.push('real refresh button + real store slice: one forced scan, one final snapshot', 'busy state and disabled button while scan is pending; chart remains visible', 'same-minute refresh retains its window; completion restores refresh button')
  receipt.probe = probe
  await page.screenshot({ path: join(evidence, 'refresh-completed.png'), animations: 'disabled' })
  assert.deepEqual(receipt.errors, [])
  receipt.passed = true
} finally {
  if (browser) { await browser.close(); receipt.browserClosed = true }
  if (server?.started) { await stopFixtureServer(); receipt.serverStopped = true }
  writeFileSync(join(evidence, 'ui-refresh.json'), JSON.stringify(receipt, null, 2) + '\n')
}
console.log(JSON.stringify(receipt))
