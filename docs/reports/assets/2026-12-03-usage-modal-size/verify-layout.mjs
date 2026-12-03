import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import {
  ensureFixtureServer,
  stopFixtureServer
} from '../../../../config/scripts/component-fixtures/fixture-server-client.mjs'

const evidence = import.meta.dirname
mkdirSync(evidence, { recursive: true })
const server = await ensureFixtureServer()
const result = {
  passed: false,
  measurements: [],
  checks: [],
  errors: [],
  failedResources: [],
  browserClosed: false
}
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({
    viewport: { width: 1920, height: 989 },
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    reducedMotion: 'reduce',
    serviceWorkers: 'block'
  })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (error) => result.errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400)
      result.failedResources.push({ url: response.url(), status: response.status() })
  })
  await page.route('**/*', (route) =>
    new URL(route.request().url()).origin === server.url ? route.continue() : route.abort()
  )
  await page.goto(server.url + '/fixtures.html?worker=1')
  await page.waitForFunction(() => Boolean(window.__tavroComponentFixtureHost))
  for (const theme of ['dark', 'light']) {
    await page.evaluate(
      (theme) =>
        window.__tavroComponentFixtureHost.render('stats/UsageOverviewLoading:modalReady', theme),
      theme
    )
    await page.waitForFunction(() => document.documentElement.dataset.fixtureState === 'ready')
    await page.evaluate(async () => {
      const { reference } = await import('/src/components/stats/UsageOverviewPane.fixture.tsx')
      const { useAppStore } = await import('/src/store/index.ts')
      useAppStore.setState(reference.store)
      const { openT3UsageModal } = await import('/src/components/stats/t3-code/T3UsageModal.tsx')
      openT3UsageModal('cost')
      document.getElementById('component-fixture-frame').style.width = '100%'
    })
    await page.locator('[data-slot="t3-usage-overview"]').waitFor()
    for (const [width, height] of [
      [1920, 989],
      [1440, 900],
      [1024, 768],
      [768, 720]
    ]) {
      await page.setViewportSize({ width, height })
      await page.waitForFunction(
        ({ width, height }) => {
          const rect = document
            .querySelector('[data-slot="dialog-content"]')
            .getBoundingClientRect()
          return (
            rect.width === Math.min(1280, width - 32) && rect.height === Math.min(896, height - 56)
          )
        },
        { width, height }
      )
      const metrics = await page.locator('[data-slot="dialog-content"]').evaluate((dialog) => {
        const body = dialog.querySelector('[data-slot="t3-usage-modal"]')
        const scroll = body.lastElementChild
        const header = body.querySelector('header')
        const rect = dialog.getBoundingClientRect()
        const close = [...header.querySelectorAll('button')].at(-1).getBoundingClientRect()
        return {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          bodyWidth: scroll.clientWidth,
          contentWidth: scroll.scrollWidth,
          scrollHeight: scroll.scrollHeight,
          visibleHeight: scroll.clientHeight,
          headerHeight: header.getBoundingClientRect().height,
          closeRight: close.right,
          closeBottom: close.bottom
        }
      })
      assert.equal(metrics.width, Math.min(1280, width - 32))
      assert.equal(metrics.height, Math.min(896, height - 56))
      assert.ok(metrics.x >= 16 && metrics.y >= 28)
      assert.ok(metrics.closeRight <= width - 16 && metrics.closeBottom < height - 28)
      assert.ok(metrics.contentWidth <= metrics.bodyWidth, 'content must not scroll horizontally')
      result.measurements.push({ theme, viewport: { width, height }, ...metrics })
      if (width === 1920 || width === 1024) {
        await page.screenshot({
          path: join(evidence, `usage-${width}-${theme}.png`),
          animations: 'disabled'
        })
      }
    }
    const scroll = page.locator('[data-slot="t3-usage-modal"] > div').last()
    const headerTop = await page
      .locator('[data-slot="t3-usage-modal"] header')
      .evaluate((el) => el.getBoundingClientRect().top)
    await scroll.evaluate((el) => {
      el.scrollTop = el.scrollHeight
    })
    assert.ok(await scroll.evaluate((el) => el.scrollTop > 0))
    assert.equal(
      await page
        .locator('[data-slot="t3-usage-modal"] header')
        .evaluate((el) => el.getBoundingClientRect().top),
      headerTop
    )
    result.checks.push(`${theme}: scroll content while header and close remain accessible`)
    await page.keyboard.press('Escape')
    await page.locator('[data-slot="dialog-content"]').waitFor({ state: 'hidden' })
    result.checks.push(`${theme}: Escape closes the modal`)
    await page.evaluate(async () => {
      const { openT3UsageModal } = await import('/src/components/stats/t3-code/T3UsageModal.tsx')
      openT3UsageModal('limits')
    })
    await page.locator('[data-slot="dialog-content"]').waitFor()
    await page.locator('[data-slot="t3-usage-modal"] header button').last().click()
    await page.locator('[data-slot="dialog-content"]').waitFor({ state: 'hidden' })
    result.checks.push(`${theme}: limits opens and the close button closes the modal`)
  }
  assert.deepEqual(result.errors, [])
  assert.deepEqual(result.failedResources, [])
  result.passed = true
} finally {
  await browser?.close()
  result.browserClosed = true
  if (server.started) await stopFixtureServer()
  writeFileSync(join(evidence, 'layout-results.json'), JSON.stringify(result, null, 2) + '\n')
}
console.log(JSON.stringify(result))
