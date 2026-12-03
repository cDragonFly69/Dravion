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
  server = await createServer({ configFile: 'config/vite.fixtures.config.ts', server: { host: '127.0.0.1', port: 0, open: false, hmr: false }, logLevel: 'warn', plugins: [{ name: 'fixture-optional-favicon', configureServer(vite) { vite.middlewares.use('/favicon.ico', (_request, response) => { response.statusCode = 204; response.end() }) } }] })
  await server.listen()
  const address = server.httpServer.address()
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const observed = { newContext: async (options) => {
    const context = await browser.newContext(options)
    await context.route('**/*', route => {
      const url = new URL(route.request().url())
      return url.hostname === '127.0.0.1' ? route.continue() : route.abort()
    })
    context.on('page', created => { page = created; created.on('pageerror', error => record.pageErrors.push(error.message)) })
    return context
  } }
  const runner = createFixturePageRunner(`http://127.0.0.1:${address.port}`, Promise.resolve(observed))
  const cases = [
    ['turn', ['本轮用量', '537,954 tok', '87.5%', '66,768 tok', '467,946 tok', '3,240 tok']],
    ['missing', ['没有记录用量', '未记录']],
    ['zero', ['0 tok', '—']],
    ['resumed', ['最近一次请求用量', '不代表整轮总用量', 'gpt-6.1-sol']],
    ['cacheWrite', ['缓存写入', '1,000 tok', '45.0%']]
  ]
  for (const [example, expected] of cases) {
    for (const theme of ['dark', 'light']) {
      const shot = await runner.screenshotFixture(`native-chat/usage/NativeChatMessageUsage:${example}`, theme, 1, screenshots)
      record.results.push(shot)
      assert.equal(shot.error, undefined)
      const popup = page.locator('[data-slot="popover-content"]')
      const text = await popup.innerText()
      expected.forEach(value => assert.ok(text.includes(value), `${example}: missing ${value}; ${text}`))
      const button = page.locator('[data-native-chat-message-usage]')
      const size = await button.boundingBox()
      assert.ok(size.height >= 32 && size.width >= 32)
      const bounds = await popup.boundingBox()
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= page.viewportSize().width)
      await page.keyboard.press('Escape')
      await popup.waitFor({ state: 'hidden' })
      await button.focus()
      await page.keyboard.press('Enter')
      await popup.waitFor({ state: 'visible' })
      record.checks.push({ example, theme, text, keyboard: true, bounds })
    }
  }
  for (const theme of ['dark', 'light']) {
    const shot = await runner.screenshotFixture('native-chat/messages/actions/NativeChatMessageMenu:menu', theme, 1, screenshots)
    record.results.push(shot)
    assert.equal(shot.error, undefined)
    await page.getByRole('menuitem', { name: '回复', exact: true }).click()
    assert.equal(await page.locator('[data-reply-result]').innerText(), 'Quoted reply added to draft')
    await page.evaluate(() => { window.__copiedMessageId = null; window.api.ui.writeClipboardText = async text => { window.__copiedMessageId = text } })
    await page.locator('[data-native-chat-message-menu]').click()
    await page.getByRole('menuitem', { name: '复制消息 ID', exact: true }).click()
    assert.equal(await page.evaluate(() => window.__copiedMessageId), 'codex:synthetic:turn:7')
    const size = await page.locator('[data-native-chat-message-menu]').boundingBox()
    assert.ok(size.width >= 32 && size.height >= 32)
    record.checks.push({ example: 'menu', theme, reply: true, exactMessageIdCopied: true, size })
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
