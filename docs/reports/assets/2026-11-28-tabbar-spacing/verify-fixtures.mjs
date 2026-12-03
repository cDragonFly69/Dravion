import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-tabbar-spacing')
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
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 1400, height: 800 } })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (error) => result.errors.push(error.message))
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/fixtures.html?worker=1`)
  async function render(id, theme = 'light') {
    await page.waitForFunction(() => Boolean(window.__orcaComponentFixtureHost))
    await page.evaluate(
      ([id, theme]) => window.__orcaComponentFixtureHost.render(id, theme),
      [id, theme]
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
  async function checkHeader(name) {
    const metrics = await page.evaluate(() => {
      const controls = document.querySelector('[data-titlebar-left-controls]')
      const tab = document.querySelector('[data-testid="sortable-tab"]')
      const row = document.querySelector('[data-tab-group-strip-id]')
      const rect = (node) => {
        const r = node.getBoundingClientRect()
        return {
          x: r.x,
          y: r.y,
          right: r.right,
          bottom: r.bottom,
          width: r.width,
          height: r.height
        }
      }
      return {
        controls: rect(controls),
        tab: rect(tab),
        row: rect(row),
        buttons: [...controls.querySelectorAll('button')].map((button) => ({
          label: button.getAttribute('aria-label') ?? button.textContent,
          ...rect(button)
        })),
        font: getComputedStyle(tab).fontSize,
        icon: rect(tab.querySelector('[data-agent-icon]'))
      }
    })
    assert.ok(
      metrics.controls.right <= metrics.tab.x + 1,
      `${name}: controls overlap first tab ${JSON.stringify(metrics)}`
    )
    assert.ok(metrics.row.height >= 44)
    assert.equal(metrics.font, '14px')
    assert.ok(metrics.icon.width >= 18)
    for (const button of metrics.buttons) {
      assert.ok(button.width >= 36 && button.height >= 36, `${name}: small ${button.label}`)
      assert.ok(button.right <= metrics.controls.right + 1, `${name}: clipped ${button.label}`)
    }
    const plus = page.locator('[data-contextual-tour-target="tab-create-menu"]')
    assert.ok((await plus.boundingBox()).width >= 36)
    await plus.click()
    await page.getByRole('menu').waitFor()
    await page.keyboard.press('Escape')
    result.checks.push({ name, ...metrics })
  }
  for (const theme of ['light', 'dark']) {
    for (const name of [
      'sidebar',
      'narrowSidebar',
      'collapsed',
      'legacy',
      'legacyCollapsed',
      'narrowWindow'
    ]) {
      await render(`app-shell/chrome/TitlebarSpacing:${name}`, theme)
      await page.locator('[data-testid="sortable-tab"]').first().waitFor()
      await checkHeader(`${theme}-${name}`)
      await shot(`header-${theme}-${name}`)
      if (name === 'narrowSidebar') {
        // Resize the real column without updating Zustand, as an in-progress sidebar drag does.
        await page.locator('[data-fixture-sidebar]').evaluate((node) => {
          node.style.width = '180px'
        })
        await page.waitForFunction(() => {
          const control = document
            .querySelector('[data-titlebar-left-controls]')
            .getBoundingClientRect()
          const tab = document.querySelector('[data-testid="sortable-tab"]').getBoundingClientRect()
          return tab.x >= control.right - 1
        })
        await checkHeader(`${theme}-live-resize`)
      }
    }
    for (const name of ['single', 'long', 'narrow', 'overflowing', 'mixedTypes']) {
      await render(`tab-bar/TabBar:${name}`, theme)
      await shot(`tabs-${theme}-${name}`)
    }
    await render('tab-bar/TabBar:overflowing', theme)
    const right = page.getByRole('button', { name: /Scroll tabs right|向右滚动标签页/ })
    await right.click()
    await page.waitForFunction(
      () => document.querySelector('[data-tab-strip-scroller]').scrollLeft > 0
    )
    const plus = page.locator('[data-contextual-tour-target="tab-create-menu"]')
    await plus.focus()
    await page.keyboard.press('Enter')
    await page.getByRole('menu').waitFor()
    await page.keyboard.press('Escape')
    result.checks.push({ name: `${theme}-overflow-scroll-keyboard-new-tab` })
    for (const name of ['homeOnly', 'homeOverflowing', 'homeNarrowSplit']) {
      await render(`tab-bar/TabBarBotHome:${name}`, theme)
      await shot(`bot-tabs-${theme}-${name}`)
    }
  }
  assert.deepEqual(result.errors, [])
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
