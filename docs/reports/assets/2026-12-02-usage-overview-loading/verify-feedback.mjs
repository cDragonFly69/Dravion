import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { RuntimeClient } from '../../../../src/cli/runtime/client.ts'

const evidence = import.meta.dirname
const { url: origin } = JSON.parse(readFileSync('.cache/fixtures/server.json', 'utf8'))
const client = new RuntimeClient(join(homedir(), 'Library/Application Support/Tavro'), 12000, null, null)
const { result: snapshot } = await client.call('usage.call', {
  method: 'codexUsage:getSnapshot', params: { scope: 'tavro', range: '30d', limit: 0 }
})
const result = { passed: false, checks: [], errors: [], browserClosed: false }
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-background-networking'] })
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai',
    reducedMotion: 'reduce', serviceWorkers: 'block'
  })
  page.setDefaultTimeout(10000)
  page.on('pageerror', error => result.errors.push(error.message))
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  await page.goto(origin + '/fixtures.html?worker=1')
  await page.waitForFunction(() => Boolean(window.__tavroComponentFixtureHost))
  for (const [name, role, expected] of [
    ['modalLoading', 'status', /正在加载/],
    ['modalScanning', 'status', /扫描中/],
    ['modalReadFailed', 'alert', /无法加载/],
    ['modalScanFailed', 'alert', /Synthetic scan error/],
    ['modalEmpty', 'status', /尚未找到/],
    ['paneLoading', 'status', /正在加载/],
    ['paneScanning', 'status', /扫描中/],
    ['paneReadFailed', 'alert', /无法加载/],
    ['paneEmpty', 'status', /尚未找到/]
  ]) {
    await page.evaluate(name => window.__tavroComponentFixtureHost.render('stats/UsageOverviewLoading:' + name, 'dark'), name)
    const notice = page.getByRole(role).first()
    await notice.waitFor()
    assert.match(await notice.innerText(), expected)
    if (!name.endsWith('Empty')) assert.ok(!(await page.locator('body').innerText()).includes('尚未找到本地'))
    result.checks.push(name)
  }
  await page.evaluate(() => window.__tavroComponentFixtureHost.render('stats/UsageOverviewLoading:modalLoading', 'light'))
  await page.getByRole('status').waitFor()
  await page.evaluate(async snapshot => {
    const { useAppStore } = await import('/src/store/index.ts')
    useAppStore.setState({
      codexUsageScanState: snapshot.scanState,
      codexUsageSummary: { ...snapshot.summary, topProject: null },
      codexUsageDaily: snapshot.daily,
      codexUsageModelBreakdown: [], codexUsageProjectBreakdown: [], codexUsageRecentSessions: []
    })
  }, { scanState: snapshot.scanState, summary: snapshot.summary, daily: snapshot.daily })
  const overview = page.locator('[data-slot="t3-usage-overview"]')
  await overview.waitFor()
  const totalLabel = await overview.locator('section').first().locator('p').first().innerText()
  assert.equal(totalLabel, '3.61B')
  assert.ok((await overview.innerText()).includes(String(snapshot.summary.sessions)))
  assert.ok(!(await page.locator('body').innerText()).includes('尚未找到本地'))
  await page.screenshot({ path: join(evidence, 'screenshots/live-codex-overview.png'), animations: 'disabled' })
  result.checks.push('live RPC snapshot replaces loading state with the Codex overview')
  result.live = { sessions: snapshot.summary.sessions, totalTokens: snapshot.summary.totalTokens, displayed: totalLabel }
  await page.evaluate(async () => {
    const { useAppStore } = await import('/src/store/index.ts')
    useAppStore.setState({ codexUsageFailure: { read: false, refresh: true, terminal: false, setting: false } })
  })
  await page.getByRole('alert').waitFor()
  assert.equal(await overview.isVisible(), true)
  result.checks.push('failed refresh preserves the last confirmed usage')
  assert.deepEqual(result.errors, [])
  result.passed = true
} finally {
  await browser?.close()
  result.browserClosed = true
  writeFileSync(join(evidence, 'verification/feedback.json'), JSON.stringify(result, null, 2) + '\n')
}
console.log(JSON.stringify(result))
