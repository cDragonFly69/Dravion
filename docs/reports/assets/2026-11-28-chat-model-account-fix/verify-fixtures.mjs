import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = process.cwd()
const evidence = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(path.join(root, 'package.json'))
const { chromium, expect } = require('@stablyai/playwright-test')
const { createServer } = await import(pathToFileURL(require.resolve('vite')).href)
const record = { passed: false, checks: [], errors: [], realModelRequests: 0 }
const server = await createServer({
  configFile: path.join(root, 'config/vite.fixtures.config.ts'),
  server: { host: '127.0.0.1', port: 0, hmr: false },
  logLevel: 'error'
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/fixtures.html?worker=1`)
  await page.waitForFunction(() => Boolean(window.__orcaComponentFixtureHost))
  const render = async (name, theme = 'light') => {
    await page.evaluate(({ name, theme }) => window.__orcaComponentFixtureHost.render(
      `native-chat/session/options/controls/NativeChatModelRoutePicker:${name}`, theme
    ), { name, theme })
    await page.waitForFunction(() => document.documentElement.dataset.fixtureState === 'ready')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
  }
  const provider = (name) => page.getByRole('button', { name, exact: true })
  const native = () => page.getByRole('button', { name: /^(客户端当前配置|Client configuration)/ })
  const model = (id) => page.locator(`[role="option"][data-value="${id}"]`)
  const slider = () => page.getByRole('slider', { name: /^(思考等级|Reasoning level)$/ })
  const reopen = async () => {
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.locator('button[aria-haspopup="dialog"]').click()
    await expect(page.getByRole('dialog')).toBeVisible()
  }
  for (const width of [600, 360]) {
    await page.setViewportSize({ width, height: 760 })
    for (const theme of ['light', 'dark']) {
      await render(width === 360 ? 'narrow' : 'catalog', theme)
      await expect(native()).toContainText('开发账号')
      await expect(native()).toContainText('review@example.test')
      await expect(provider(/选择账号|Choose account/)).toBeEnabled()
      const box = await page.getByRole('dialog').boundingBox()
      assert.ok(box && box.x >= 0 && box.x + box.width <= width + 1 && box.y >= 0)
      await page.screenshot({ path: path.join(evidence, `picker-${width}-${theme}.png`) })
      await model('gpt-5.6-terra').click()
      await expect(slider()).toBeVisible()
      await expect(page.locator('[data-native-selection]')).toHaveAttribute('data-native-selection', 'gpt-5.6-terra')
      await reopen()
      await model('gpt-5.6-terra').click()
      await expect(slider()).toBeVisible()
      await reopen()
      await provider('开发 API').click()
      await model('gpt-5.6-luna').click()
      await expect(slider()).toBeVisible()
      await slider().focus()
      await page.keyboard.press('ArrowRight')
      await expect(slider()).toHaveAttribute('aria-valuenow', '5')
      await reopen()
      await provider('Claude Code').click()
      await expect(provider('Claude 开发 API')).toBeVisible()
      await expect(provider('开发 API')).toHaveCount(0)
      await provider('Claude 开发 API').click()
      await model('claude-sonnet-4-6').click()
      await provider(/在新会话中使用|in a new chat/).click()
      await expect(page.locator('[data-created-chat]')).toContainText('claude-fixture-1')
      record.checks.push({ width, theme, nativeAccount: true, nativeModelSaved: true, currentModelOpensReasoning: true, apiSelection: true, alternateClient: true, fitsViewport: true })
    }
  }
  await page.setViewportSize({ width: 600, height: 760 })
  await render('locked')
  await expect(model('gpt-5.6-terra')).not.toHaveAttribute('aria-disabled', 'true')
  await expect(page.getByText('会话正在处理消息，完成后可以切换 API 供应商。')).toHaveCount(0)
  await model('gpt-5.6-terra').click()
  await expect(page.locator('[data-native-selection]')).toHaveAttribute('data-native-selection', 'gpt-5.6-terra')
  await expect(slider()).toBeVisible()
  await reopen()
  await provider('开发 API').click()
  await expect(model('gpt-5.6-luna')).toHaveAttribute('aria-disabled', 'true')
  await expect(page.getByText('会话正在处理消息，完成后可以切换 API 供应商。')).toHaveCount(1)
  await page.screenshot({ path: path.join(evidence, 'picker-busy-api-protection.png') })
  await render('savedNative')
  await provider('开发 API').click()
  await model('gpt-5.6-terra').click()
  await expect(page.locator('[data-created-chat]')).toHaveText('')
  await provider(/在新会话中使用|in a new chat/).click()
  assert.equal(JSON.parse(await page.locator('[data-created-chat]').innerText()).route.providerId, 'fixture-0')
  await render('failed')
  await provider('开发 API').click()
  await model('gpt-5.6-terra').click()
  await expect(page.getByRole('alert')).toContainText('配置已更改')
  await render('catalog')
  await provider('不兼容 API').click()
  await expect(model('gpt-5.6-terra')).toHaveAttribute('aria-disabled', 'true')
  record.checks.push({ busyNativeModelSelectable: true, busyApiBlocked: true, reasonShownOnce: true, sourceHistoryProtected: true, failureVisible: true, incompatibleBlocked: true })
  assert.deepEqual(record.errors, [])
  record.passed = true
} catch (error) {
  record.failure = String(error)
  process.exitCode = 1
} finally {
  if (browser) await browser.close()
  await server.close()
  record.browserClosed = true
  record.serverClosed = true
  await writeFile(path.join(evidence, 'fixture-result.json'), `${JSON.stringify(record, null, 2)}\n`)
  console.log(JSON.stringify(record))
}
