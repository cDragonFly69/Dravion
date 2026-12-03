import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-tool-hub-image-api')
const require = createRequire(path.join(root, 'package.json'))
const { chromium } = require('playwright-core')
const { createServer } = await import(pathToFileURL(require.resolve('vite')).href)
const result = { passed: false, checks: [], screenshots: [], errors: [] }
const server = await createServer({
  configFile: path.join(root, 'config/vite.fixtures.config.ts'),
  server: { host: '127.0.0.1', port: 0, hmr: false },
  logLevel: 'error'
})
let browser
try {
  await mkdir(evidence, { recursive: true })
  await server.listen()
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 900, height: 900 } })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (error) => result.errors.push(error.message))
  await page.goto(`${origin}/fixtures.html?worker=1`)
  async function render(name, theme = 'light') {
    await page.waitForFunction(() => Boolean(window.__orcaComponentFixtureHost))
    await page.evaluate(
      ([name, theme]) =>
        window.__orcaComponentFixtureHost.render(`app-rail/AppRail:${name}`, theme),
      [name, theme]
    )
    await page.waitForFunction(() =>
      ['ready', 'error'].includes(document.documentElement.dataset.fixtureState)
    )
    assert.equal(await page.evaluate(() => document.documentElement.dataset.fixtureState), 'ready')
    await page.evaluate(() => document.fonts.ready)
  }
  async function shot(name) {
    await page
      .locator('#component-fixture-frame')
      .screenshot({ path: path.join(evidence, `${name}.png`), animations: 'disabled' })
    result.screenshots.push(`${name}.png`)
  }
  for (const theme of ['light', 'dark']) {
    await render('toolHubTall', theme)
    for (const id of ['knowledge', 'image-studio', 'accounts']) {
      const button = page.locator(`[data-app-rail-item="${id}"]`)
      await button.waitFor({ state: 'visible' })
      const box = await button.boundingBox()
      const icon = await button.locator('svg').boundingBox()
      assert.ok(box.width >= 44 && box.height >= 44 && icon.width >= 24)
    }
    const focused = page.locator('[data-app-rail-item="knowledge"]')
    await focused.focus()
    await page.keyboard.press('ArrowDown')
    assert.equal(
      await page.evaluate(() => document.activeElement?.getAttribute('data-app-rail-item')),
      'image-studio'
    )
    await shot(`navigation-${theme}`)
    await render('toolHubShort', theme)
    await page.locator('[data-app-rail-item="more"]').click()
    result.menu = await page.getByRole('menu').innerText()
    if (!(await page.locator('[data-app-rail-item="knowledge"]').isVisible())) {
      await page.getByRole('menuitem', { name: /Knowledge|知识库/ }).waitFor({ state: 'visible' })
    }
    await page.getByRole('menuitem', { name: /Image studio|生图区/ }).waitFor({ state: 'visible' })
    await page
      .getByRole('menuitem', { name: /Manage accounts|管理账号/ })
      .waitFor({ state: 'visible' })
    await shot(`navigation-short-${theme}`)
    await page.keyboard.press('Escape')
    await page.waitForFunction(
      () => document.activeElement?.getAttribute('data-app-rail-item') === 'more'
    )
    assert.equal(
      await page.evaluate(() => document.activeElement?.getAttribute('data-app-rail-item')),
      'more'
    )
  }
  await render('toolHubLegacySidebar')
  for (const label of [/Knowledge|知识库/, /Image studio|生图区/, /Manage accounts|管理账号/]) {
    const box = await page.getByRole('button', { name: label }).boundingBox()
    assert.ok(box && box.height >= 44)
  }
  await shot('navigation-legacy')
  await render('toolHubWebUnavailable')
  assert.equal(
    await page
      .locator(
        '[data-app-rail-item="knowledge"], [data-app-rail-item="image-studio"], [data-app-rail-item="accounts"]'
      )
      .count(),
    0
  )
  assert.deepEqual(result.errors, [])
  result.checks.push(
    '44px targets and 24px glyphs; light/dark themes; keyboard focus; short-window overflow; legacy sidebar; desktop capability gating'
  )
  result.passed = true
} catch (error) {
  result.failure = String(error)
  throw error
} finally {
  if (browser) {
    await browser.close()
  }
  await server.close()
  result.browserClosed = true
  result.serverClosed = true
  await writeFile(
    path.join(evidence, 'fixture-result.json'),
    `${JSON.stringify(result, null, 2)}\n`
  )
  console.log(JSON.stringify(result))
}
