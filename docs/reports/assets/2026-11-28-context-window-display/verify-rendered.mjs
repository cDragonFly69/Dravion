import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import { createFixturePageRunner } from '../../../../config/scripts/component-fixtures/fixture-page-runner.mjs'

const evidence = import.meta.dirname
const screenshots = path.join(evidence, 'screenshots')
mkdirSync(screenshots, { recursive: true })
const record = { passed: false, results: [], checks: [], pageErrors: [], cleanup: false }
let server
let browser
let page
try {
  server = await createServer({
    configFile: 'config/vite.fixtures.config.ts',
    server: { host: '127.0.0.1', port: 0, open: false, hmr: false },
    logLevel: 'warn',
    plugins: [{
      name: 'fixture-optional-favicon',
      configureServer(vite) {
        vite.middlewares.use('/favicon.ico', (_request, response) => {
          response.statusCode = 204
          response.end()
        })
      }
    }]
  })
  await server.listen()
  const address = server.httpServer.address()
  assert.ok(address && typeof address === 'object')
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const observed = {
    newContext: async (options) => {
      const context = await browser.newContext(options)
      context.on('page', (created) => {
        page = created
        created.on('pageerror', (error) => record.pageErrors.push(error.message))
      })
      return context
    }
  }
  const runner = createFixturePageRunner(`http://127.0.0.1:${address.port}`, Promise.resolve(observed))
  const examples = [
    ['codexReference', ['背景信息窗口：', '37% 已用（剩余 63%）', '已用 95k 标记，共 258.4k']],
    ['dravionReading', ['41% 已用（剩余 59%）', '已用 105.6k 标记，共 258.4k']],
    ['narrowEnglish', ['Context window:', '41% used (59% left)', '105.6k tokens used, 258.4k total']],
    ['traditionalChinese', ['背景資訊視窗：', '41% 已用（剩餘 59%）']],
    ['overCapacity', ['103% 已用（剩余 0%）']],
    ['estimated', ['21% 已用（剩余 79%）', '根据上一次响应的估算值']],
    ['deferredTools', ['MCP tools (deferred)', '542k']]
  ]
  for (const [example, texts] of examples) {
    for (const theme of ['dark', 'light']) {
      const shot = await runner.screenshotFixture(`native-chat/usage/NativeChatContextUsageRing:${example}`, theme, 1, screenshots)
      record.results.push(shot)
      assert.equal(shot.error, undefined)
      assert.deepEqual(shot.pageErrors, [])
      const content = page.locator('[data-slot="popover-content"]')
      const text = await content.innerText()
      for (const expected of texts) assert.ok(text.includes(expected), `${example}: ${expected}; got ${text}`)
      assert.equal(await content.locator('[role="progressbar"]').count(), 0)
      const button = page.locator('button[data-native-chat-context-usage]')
      const bounds = await button.boundingBox()
      assert.ok(bounds.width >= 32 && bounds.height >= 32)
      const popup = await content.boundingBox()
      assert.ok(popup.x >= 0 && popup.x + popup.width <= page.viewportSize().width)
      if (example === 'narrowEnglish') {
        const frame = await page.locator('#component-fixture-frame').boundingBox()
        assert.ok(popup.x >= frame.x && popup.x + popup.width <= frame.x + frame.width)
      }
      await button.focus()
      await page.keyboard.press('Escape')
      await content.waitFor({ state: 'hidden' })
      await button.focus()
      await page.keyboard.press('Enter')
      await content.waitFor({ state: 'visible' })
      record.checks.push({ example, theme, text, keyboard: true, button: bounds, popup })
    }
  }
  assert.deepEqual(record.pageErrors, [])
  record.passed = true
} finally {
  await browser?.close()
  await server?.close()
  record.cleanup = true
  writeFileSync(path.join(evidence, 'rendered.json'), `${JSON.stringify(record, null, 2)}\n`)
}
console.log(JSON.stringify({ passed: record.passed, scenarios: record.results.length, cleanup: record.cleanup }))
assert.equal(record.passed, true)
