import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ensureFixtureServer, stopFixtureServer } from '../../../../config/scripts/component-fixtures/fixture-server-client.mjs'

const require = createRequire(path.join(process.cwd(), 'package.json'))
const { chromium, expect } = require('@stablyai/playwright-test')
const evidence = path.dirname(fileURLToPath(import.meta.url))
const record = { boundary: 'Real renderer with synthetic catalogs; IPC verified separately', cases: [], errors: [], browserClosed: false, fixtureServerStopped: false }
await mkdir(path.join(evidence, 'ui'), { recursive: true })
let server, browser
try {
  server = await ensureFixtureServer()
  browser = await chromium.launch({ headless: true, channel: 'chrome' })
  const page = await browser.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  await page.goto(`${server.url}/fixtures.html?worker=1`)
  await page.waitForFunction(() => Boolean(window.__orcaComponentFixtureHost))
  const render = async (name, theme = 'light') => {
    await page.evaluate(({ name, theme }) => window.__orcaComponentFixtureHost.render(
      `native-chat/session/options/controls/NativeChatModelRoutePicker:${name}`, theme
    ), { name, theme })
    await page.waitForFunction(() => document.documentElement.dataset.fixtureState === 'ready')
    await expect(page.getByRole('dialog')).toBeVisible()
  }
  const provider = (name) => page.getByRole('button', { name, exact: true })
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
      await provider(/^(思考等级|Reasoning level)$/).click()
      await expect(slider()).toBeVisible()
      await reopen()
      await provider('开发 API').click()
      await model('gpt-5.6-terra').click()
      await expect(slider()).toBeVisible()
      const before = Number(await slider().getAttribute('aria-valuenow'))
      await slider().focus()
      await page.keyboard.press('ArrowRight')
      await expect(slider()).toHaveAttribute('aria-valuenow', String(before + 1))
      await page.screenshot({ path: path.join(evidence, 'ui', `reasoning-${width}-${theme}.png`) })
      await reopen()
      await provider('Claude Code').click()
      await expect(provider('Claude 开发 API')).toBeVisible()
      await expect(provider('Claude 备用 API')).toBeVisible()
      await expect(provider('开发 API')).toHaveCount(0)
      await provider('Claude 开发 API').click()
      await model('claude-sonnet-4-6').click()
      const confirm = page.getByRole('button', { name: /在新会话中使用|in a new chat/ })
      await expect(confirm).toBeEnabled()
      const box = await page.getByRole('dialog').boundingBox()
      assert(box && box.x >= 0 && box.x + box.width <= width + 1 && box.y >= 0)
      const refresh = await provider(/刷新模型来源|Refresh model sources/).boundingBox()
      assert(refresh && refresh.y + refresh.height <= box.y + box.height + 1, 'Refresh button must be fully inside the popover')
      await page.screenshot({ path: path.join(evidence, 'ui', `claude-${width}-${theme}.png`) })
      await confirm.click()
      await expect(page.locator('[data-created-chat]')).toContainText('claude-fixture-1')
      const created = JSON.parse(await page.locator('[data-created-chat]').innerText())
      assert.equal(created.app, 'claude')
      assert.equal(created.route.model, 'claude-sonnet-4-6')
      assert.equal(created.route.effort, undefined)
      record.cases.push({ width, theme, directReasoning: true, saveEffort: true, clientCatalogIsolation: true, explicitNewChat: true, withinViewport: true })
    }
  }
  await page.setViewportSize({ width: 600, height: 760 })
  await render('savedNative')
  await provider('开发 API').click()
  await expect(model('gpt-5.6-terra')).not.toHaveAttribute('aria-disabled', 'true')
  await model('gpt-5.6-terra').click()
  await expect(page.locator('[data-created-chat]')).toHaveText('')
  await page.screenshot({ path: path.join(evidence, 'ui', 'saved-codex-new-chat.png') })
  await page.getByRole('button', { name: /在新会话中使用|in a new chat/ }).click()
  assert.equal(JSON.parse(await page.locator('[data-created-chat]').innerText()).route.providerId, 'fixture-0')
  record.cases.push({ savedCodexSource: 'native', selectable: true, explicitNewChat: true })
  await render('savedCcSwitch')
  await provider('备用 API').click()
  await model('gpt-5.5').click()
  await expect(slider()).toBeVisible()
  await expect(page.locator('[data-created-chat]')).toHaveText('')
  await slider().focus()
  await page.keyboard.press('Home')
  await expect(slider()).toHaveAttribute('aria-valuetext', /Default|默认/)
  await reopen()
  await provider(/^(客户端当前配置|Client configuration)$/).click()
  await model('gpt-5.6-sol').click()
  await page.getByRole('button', { name: /在新会话中使用|in a new chat/ }).click()
  assert.equal(JSON.parse(await page.locator('[data-created-chat]').innerText()).route, null)
  record.cases.push({ savedCodexSource: 'cc-switch', sameSourceInPlace: true, restoreDefaultEffort: true, nativeCreatesChat: true })
  await render('locked')
  await provider('开发 API').click()
  await expect(model('gpt-5.6-terra')).toHaveAttribute('aria-disabled', 'true')
  await render('failed')
  await provider('开发 API').click()
  await model('gpt-5.6-terra').click()
  await expect(page.getByRole('alert')).toContainText('配置已更改')
  await render('catalog')
  await provider('不兼容 API').click()
  await expect(model('gpt-5.6-terra')).toHaveAttribute('aria-disabled', 'true')
  record.cases.push({ busyPreserved: true, failureVisible: true, incompatibleBlocked: true })
  assert.deepEqual(record.errors, [])
  record.passed = true
} catch (error) {
  record.failure = String(error)
  process.exitCode = 1
} finally {
  if (browser) { await browser.close(); record.browserClosed = true }
  if (server?.started) record.fixtureServerStopped = await stopFixtureServer()
  await writeFile(path.join(evidence, 'fixture-result.json'), JSON.stringify(record, null, 2) + '\n')
  console.log(JSON.stringify(record))
}
