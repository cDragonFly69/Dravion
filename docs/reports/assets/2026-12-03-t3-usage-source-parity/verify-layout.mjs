import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { ensureFixtureServer, stopFixtureServer } from '../../../../config/scripts/component-fixtures/fixture-server-client.mjs'

const evidence = import.meta.dirname
const result = { passed: false, fixture: 'stats/t3-code/T3UsageModal:costOverview', synthetic: true, fixedTime: '2026-12-03T04:32:00.000Z', measurements: [], checks: [], errors: [], failedResources: [], browserClosed: false, serverStopped: false }
let browser
let server
try {
  server = await ensureFixtureServer()
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 1616, height: 780 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', reducedMotion: 'reduce', serviceWorkers: 'block' })
  page.setDefaultTimeout(15000)
  await page.clock.setFixedTime(new Date(result.fixedTime))
  page.on('pageerror', (error) => result.errors.push(error.message))
  page.on('response', (response) => { if (response.status() >= 400) result.failedResources.push({ url: response.url(), status: response.status() }) })
  await page.route('**/*', (route) => new URL(route.request().url()).origin === server.url ? route.continue() : route.abort())
  await page.goto(server.url + '/fixtures.html?worker=1')
  await page.waitForFunction(() => Boolean(window.__tavroComponentFixtureHost))
  for (const theme of ['light', 'dark']) {
    await page.setViewportSize({ width: 1616, height: 780 })
    await page.evaluate((theme) => window.__tavroComponentFixtureHost.render('stats/t3-code/T3UsageModal:costOverview', theme), theme)
    await page.waitForFunction(() => document.documentElement.dataset.fixtureState === 'ready')
    await page.evaluate(() => { document.getElementById('component-fixture-frame').style.width = '100%' })
    const modal = page.locator('[data-slot="t3-usage-modal"]')
    const popup = page.locator('[data-slot="dialog-content"]').first()
    await modal.locator('[data-slot="t3-usage-overview"]').waitFor()
    for (const [width, height] of [[1616,780],[1920,1080],[1024,768],[768,720],[390,844]]) {
      await page.setViewportSize({ width, height })
      const expectedWidth = width < 640 ? width : Math.min(1280, width - (width >= 1024 ? 80 : 48))
      const expectedHeight = width < 640 ? height : Math.min(960, height - (width >= 1024 ? 80 : 48))
      await page.waitForFunction(({ expectedWidth, expectedHeight }) => {
        const rect = document.querySelector('[data-slot="dialog-content"]').getBoundingClientRect()
        return Math.abs(rect.width - expectedWidth) < 0.1 && Math.abs(rect.height - expectedHeight) < 0.1
      }, { expectedWidth, expectedHeight })
      const metrics = await popup.evaluate((dialog) => {
        const rect = (element) => { const r = element.getBoundingClientRect(); return { x:r.x, y:r.y, width:r.width, height:r.height, right:r.right, bottom:r.bottom } }
        const scroll = dialog.querySelector('[data-slot="t3-usage-scroll"]')
        const page = dialog.querySelector('[data-slot="t3-usage-page"]')
        const section = dialog.querySelector('[data-slot="t3-usage-overview"] section')
        return { dialog: rect(dialog), page: rect(page), section: rect(section), left: rect(section.firstElementChild), chart: rect(section.lastElementChild), svg: rect(section.querySelector('svg[viewBox="0 0 960 260"]')), header: rect(dialog.querySelector('header')), contentWidth: scroll.scrollWidth, bodyWidth: scroll.clientWidth, visibleHeight: scroll.clientHeight, scrollHeight: scroll.scrollHeight }
      })
      assert.equal(metrics.dialog.width, expectedWidth)
      assert.equal(metrics.dialog.height, expectedHeight)
      assert.ok(metrics.contentWidth <= metrics.bodyWidth, 'no horizontal content overflow')
      assert.ok(metrics.dialog.x >= 0 && metrics.dialog.y >= 0)
      if (width === 1616) {
        assert.equal(metrics.page.width, 1024)
        assert.equal(metrics.section.width, 976)
        assert.equal(metrics.left.width, 288)
        assert.equal(metrics.chart.width, 664)
        assert.equal(metrics.svg.width, 600)
        assert.equal(metrics.svg.height, 224)
        assert.equal(metrics.section.x, 320)
      }
      result.measurements.push({ theme, viewport: {width,height}, ...metrics })
      if ([1616,1024,390].includes(width)) await page.screenshot({ path: join(evidence, 'usage-' + width + '-' + theme + '.png'), animations: 'disabled' })
    }
    await page.setViewportSize({width:1616,height:780})
    await modal.getByRole('button', {name:'所有提供方',exact:true}).click()
    assert.equal(await page.getByRole('menuitemcheckbox').count(), 9)
    assert.equal(await page.getByRole('menu').locator('svg[data-provider-package-icon]').count(), 5)
    assert.equal(await page.getByRole('menu').locator('svg image').count(), 1)
    await page.screenshot({path:join(evidence,'providers-'+theme+'.png'),animations:'disabled'})
    const codex = page.getByRole('menuitemcheckbox', {name:'Codex',exact:true})
    await codex.click()
    assert.equal(await codex.getAttribute('aria-checked'),'false')
    assert.equal(await page.getByRole('menu').count(), 1)
    await codex.click()
    await page.keyboard.press('Escape')
    result.checks.push(theme + ': eight upstream providers and original artwork, independent checkbox selection without closing')
    const plot = modal.locator('svg[viewBox="0 0 960 260"]').first()
    await plot.hover({position:{x:550,y:100}})
    await modal.locator('.surface-glass').waitFor()
    const glass = await modal.locator('.surface-glass').evaluate((e)=>getComputedStyle(e).backgroundColor)
    assert.notEqual(glass,'rgba(0, 0, 0, 0)')
    await page.screenshot({path:join(evidence,'hover-'+theme+'.png'),animations:'disabled'})
    await page.mouse.move(20,20)
    result.checks.push(theme + ': original chart hover and glass tooltip')
    const providerPaths = await plot.locator('path[stroke]').evaluateAll((nodes)=>nodes.map((n)=>n.getAttribute('d')))
    await modal.getByRole('button',{name:'gpt-6-astra',exact:true}).click()
    const model = page.locator('.t3-usage-model')
    await model.waitFor()
    const modelPaths = await model.locator('svg[viewBox="0 0 960 260"] path[stroke]').evaluateAll((nodes)=>nodes.map((n)=>n.getAttribute('d')))
    assert.equal(modelPaths.length,1)
    assert.ok(!providerPaths.includes(modelPaths[0]),'model curve must not reuse provider aggregate')
    await page.screenshot({path:join(evidence,'model-'+theme+'.png'),animations:'disabled'})
    await page.keyboard.press('Escape')
    await model.waitFor({state:'hidden'})
    result.checks.push(theme+': model dialog uses independent model history')
    await modal.getByRole('radio',{name:'过去 24 小时',exact:true}).click()
    await modal.getByText('每小时费用',{exact:true}).waitFor()
    assert.equal(await modal.locator('.sr-only tbody tr').count(),24)
    await modal.getByRole('radio',{name:'小时',exact:true}).click()
    await modal.getByRole('region',{name:'按时间查看用量明细'}).waitFor()
    assert.equal(await modal.getByRole('region',{name:'按时间查看用量明细'}).locator('tbody tr').count(),24)
    await page.screenshot({path:join(evidence,'hourly-'+theme+'.png'),animations:'disabled'})
    result.checks.push(theme + ': past 24 hours uses 24 true hourly buckets in chart and table')
    await modal.getByRole('radio',{name:'token',exact:true}).click()
    await modal.getByText('每小时处理的 token',{exact:true}).waitFor()
    await modal.getByRole('radio',{name:'90 天',exact:true}).click()
    await modal.getByText('每天处理的 token',{exact:true}).waitFor()
    result.checks.push(theme + ': token metric and 90 day window update')
    const scroll = modal.locator('[data-slot="t3-usage-scroll"]')
    const headerTop = (await modal.locator('header').boundingBox()).y
    await scroll.evaluate((e)=>{ e.scrollTop=e.scrollHeight })
    assert.ok(await scroll.evaluate((e)=>e.scrollTop>0))
    assert.equal((await modal.locator('header').boundingBox()).y,headerTop)
    result.checks.push(theme + ': content scroll leaves header accessible')
    await modal.getByRole('radio',{name:'限制',exact:true}).click()
    await modal.locator('[data-slot="t3-usage-limits-empty"]').waitFor()
    await modal.getByRole('button',{name:'关闭',exact:true}).click()
    await popup.waitFor({state:'hidden'})
    result.checks.push(theme + ': limits tab and close button work')
  }
  assert.deepEqual(result.errors,[])
  assert.deepEqual(result.failedResources,[])
  result.passed=true
} catch (error) {
  result.failure=error.stack
  throw error
} finally {
  await browser?.close()
  result.browserClosed=true
  if (server?.started) result.serverStopped = await stopFixtureServer()
  writeFileSync(join(evidence,'layout-results.json'),JSON.stringify(result,null,2)+'\n')
}
console.log(JSON.stringify(result,null,2))
