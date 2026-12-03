import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium, expect } from '@stablyai/playwright-test'
import { createServer } from 'vite'

const evidence = import.meta.dirname
const result = { passed: false, errors: [], checks: {}, screenshots: [] }
let vite
let browser
let page
try {
  vite = await createServer({
    configFile: 'config/vite.fixtures.config.ts',
    logLevel: 'error',
    server: { port: 0, host: '127.0.0.1', open: false, hmr: false }
  })
  await vite.listen()
  const origin = `http://127.0.0.1:${vite.httpServer.address().port}`
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--disable-background-networking']
  })
  page = await browser.newPage({
    viewport: { width: 1168, height: 1024 },
    deviceScaleFactor: 1,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    reducedMotion: 'reduce',
    serviceWorkers: 'block'
  })
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => result.errors.push(e.message))
  await page.route('**/*', (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort()
  )
  await page.clock.setFixedTime(new Date('2026-12-02T12:00:00+08:00'))
  const pane = page.getByTestId('usage-overview-pane')
  const body = pane.locator('[data-slot="t3-usage-overview"]')
  const groups = body.locator('[data-slot="toggle-group"]')
  const metric = groups.nth(0).locator('[data-slot="toggle-group-item"]')
  const breakdown = groups.nth(1).locator('[data-slot="toggle-group-item"]')
  const total = body.locator('section').first().locator('p').first()
  const plot = body.locator('svg[preserveAspectRatio="none"]')
  const chartTable = body.locator('table').filter({ has: page.locator('caption') })
  async function load(theme) {
    await page.goto(`${origin}/fixtures?id=stats/UsageOverviewPane:reference&theme=${theme}`)
    await expect(body).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
  }
  async function capture(name, locator) {
    await locator.screenshot({ path: path.join(evidence, `${name}.png`), animations: 'disabled' })
    result.screenshots.push(`${name}.png`)
  }
  await load('dark')
  await expect(total).toContainText('83.19')
  await expect(metric.nth(0)).toHaveAttribute('data-state', 'on')
  await expect(chartTable.locator('tbody tr')).toHaveCount(30)
  await expect(chartTable.locator('tbody tr').last()).toContainText('16.10')
  await expect(plot.locator('path[fill="none"]')).toHaveCount(4)
  result.checks.cost = {
    total: await total.innerText(),
    lastDay: await chartTable.locator('tbody tr').last().innerText()
  }
  await capture('usage-cost-dark', body)
  const bounds = await plot.boundingBox()
  await page.mouse.move(bounds.x + bounds.width - 2, bounds.y + bounds.height * 0.6)
  const tooltip = plot.locator('..').locator('div[style*="--usage-tooltip-left"]')
  await expect(tooltip).toContainText('16.10')
  await expect(tooltip).toContainText(/已知小计|known/i)
  result.checks.tooltip = await tooltip.innerText()
  await capture('usage-cost-hover', plot.locator('..'))
  await page.mouse.move(1, 1)
  await expect(tooltip).toHaveCount(0)
  await breakdown.nth(1).click()
  const dayRows = body.getByRole('region').locator('tbody tr')
  await expect(dayRows.first()).toContainText('16.10')
  await expect(dayRows).toHaveCount(7)
  result.checks.days = { rows: await dayRows.count(), newest: await dayRows.first().innerText() }
  await breakdown.nth(0).click()
  await body.getByRole('button', { name: 'gpt-5.1-codex', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('27.90')
  await expect(dialog).toContainText('2M')
  result.checks.detail = await dialog.innerText()
  await capture('usage-model-detail', dialog)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await metric.nth(1).click()
  await expect(total).toHaveText('8.49M')
  const lastTokens = await chartTable.locator('tbody tr').last().innerText()
  assert.ok(!lastTokens.includes('$'))
  result.checks.tokens = { total: await total.innerText(), lastDay: lastTokens }
  await metric.nth(0).click()
  const providerFilter = pane.locator('button[aria-haspopup="menu"]').first()
  await providerFilter.click()
  await page.getByRole('menuitemradio', { name: /Muse/i }).click()
  await expect(total).toHaveText(/未定价|未计价|Unpriced/i)
  await expect(plot).toHaveCount(0)
  await expect(body).toContainText(/没有可用的每日费用|Daily prices are unavailable/)
  await breakdown.nth(1).click()
  await expect(dayRows.first()).toContainText(/未定价|未计价|Unpriced/i)
  assert.ok(!(await dayRows.first().innerText()).includes('0.00'))
  result.checks.unpriced = {
    total: await total.innerText(),
    lastDay: await dayRows.first().innerText()
  }
  await capture('usage-unpriced', body)
  await metric.nth(1).click()
  await expect(total).toHaveText('316K')
  await load('light')
  await metric.nth(1).click()
  await breakdown.nth(1).click()
  await capture('usage-tokens-days-light', body)
  assert.deepEqual(result.errors, [])
  result.passed = true
} catch (error) {
  result.failure = String(error.stack ?? error)
  if (page && !page.isClosed()) {
    result.snapshot = await page
      .locator('body')
      .innerText()
      .catch(() => '')
  }
  throw error
} finally {
  try {
    await browser?.close()
  } finally {
    await vite?.close()
  }
  await writeFile(path.join(evidence, 'usage-ui.json'), `${JSON.stringify(result, null, 2)}\n`)
}
