import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(resolve(process.cwd(), 'package.json'))
const { chromium } = require('playwright-core')
const evidence = dirname(fileURLToPath(import.meta.url))
const { url } = JSON.parse(await readFile('.cache/fixtures/server.json', 'utf8'))
const browser = await chromium.launch({ headless: true, channel: 'chrome' })
const results = []
await mkdir(resolve(evidence, '../ui'), { recursive: true })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(`${url}/fixtures.html?worker=1`)
  await page.waitForFunction(() => Boolean(window.__orcaComponentFixtureHost))
  const render = async (name, theme = 'light') => {
    await page.evaluate(({ name, theme }) => window.__orcaComponentFixtureHost.render(
      `native-chat/session/options/controls/NativeChatModelRoutePicker:${name}`, theme
    ), { name, theme })
    await page.waitForFunction(() => document.documentElement.dataset.fixtureState === 'ready')
    await page.getByRole('dialog').waitFor({ state: 'visible' })
  }
  const option = (name) => page.getByRole('option', { name, exact: true })
  const provider = (name) => page.getByRole('button', { name, exact: true })
  const reopen = async () => {
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    const trigger = page.locator('button[aria-haspopup="dialog"]')
    await trigger.focus()
    await page.keyboard.press('ArrowDown')
    await page.getByRole('dialog').waitFor({ state: 'visible' })
  }
  for (const width of [600, 360]) {
    await page.setViewportSize({ width, height: 640 })
    for (const theme of ['light', 'dark']) {
      await render(width === 360 ? 'narrow' : 'catalog', theme)
      await page.screenshot({ path: resolve(evidence, `../ui/catalog-${width}-${theme}.png`), animations: 'disabled' })
      const dialog = await page.getByRole('dialog').boundingBox()
      const brands = await page.getByRole('toolbar').boundingBox()
      const api = await provider('开发 API').boundingBox()
      const models = await page.getByRole('combobox').boundingBox()
      assert(dialog && dialog.x >= 0 && dialog.x + dialog.width <= width, JSON.stringify({ width, dialog }))
      assert(brands && api && models && brands.x < api.x && api.x < models.x)
      assert(api.height >= 32)
      await provider('开发 API').click()
      assert.equal(await provider('开发 API').getAttribute('aria-pressed'), 'true')
      assert.equal(await provider('开发 API').getAttribute('data-variant'), 'secondary')
      assert.equal(await page.getByRole('button', { name: /官方.*客户端配置|Official.*client configuration/ }).getAttribute('data-variant'), 'ghost-inset')
      await page.mouse.move(0, 0)
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      await page.screenshot({ path: resolve(evidence, `../ui/provider-selected-${width}-${theme}.png`), animations: 'disabled' })
      await option('GPT-5.6 Terra').click()
      const slider = page.getByRole('slider', { name: /^(推理等级|Reasoning level)$/ })
      await slider.waitFor({ state: 'visible' })
      const before = Number(await slider.getAttribute('aria-valuenow'))
      await slider.focus()
      await page.keyboard.press('ArrowRight')
      assert.equal(Number(await slider.getAttribute('aria-valuenow')), before + 1)
      await reopen()
      assert.equal(await provider('开发 API').getAttribute('aria-pressed'), 'true')
      assert.equal(await option('GPT-5.6 Terra').getAttribute('aria-current'), 'true')
      await option('GPT-5.6 Terra').click()
      await slider.waitFor({ state: 'visible' })
      assert.equal(Number(await slider.getAttribute('aria-valuenow')), before + 1)
      await reopen()
      await provider('备用 API').click()
      assert.equal(await option('GPT-5.6 Terra').count(), 0)
      await provider('Anthropic').click()
      assert.equal(await provider('备用 API').getAttribute('aria-pressed'), 'true')
      assert.equal(await option('GPT-5.5').count(), 0)
      await option('Claude Sonnet 4.6').waitFor()
      await provider('OpenAI').click()
      assert.equal(await provider('备用 API').getAttribute('aria-pressed'), 'true')
      await option('GPT-5.5').click()
      await slider.waitFor({ state: 'visible' })
      await reopen()
      await page.getByRole('button', { name: /官方.*客户端配置|Official.*client configuration/ }).click()
      await option('GPT-5.6 Sol').click()
      await slider.waitFor({ state: 'visible' })
      await reopen()
      assert.equal(await page.getByRole('button', { name: /官方.*客户端配置|Official.*client configuration/ }).getAttribute('aria-pressed'), 'true')
      assert.equal(await option('GPT-5.6 Sol').getAttribute('aria-current'), 'true')
      await provider('不兼容 API').click()
      assert.equal(await option('GPT-5.6 Terra').getAttribute('aria-disabled'), 'true')
      await page.getByText('该 API 仅支持 Chat Completions，Codex 需要 Responses API。').waitFor()
      results.push({ width, theme, columnOrder: ['brand', 'provider', 'model'], providerHeight: api.height,
        saveAndReopen: true, currentModelReasoning: true, providerCatalogIsolation: true,
        brandSwitchPreservesProvider: true, restoreNative: true, incompatibleExplained: true })
    }
  }
  await page.setViewportSize({ width: 600, height: 640 })
  await render('locked')
  await provider('开发 API').click()
  assert.equal(await option('GPT-5.6 Terra').getAttribute('aria-disabled'), 'true')
  await page.getByText('会话正在处理消息，完成后可以切换 API 供应商。').waitFor()
  await render('failed')
  await provider('开发 API').click()
  await option('GPT-5.6 Terra').click()
  await page.getByRole('alert').waitFor()
  assert.match(await page.getByRole('alert').innerText(), /配置已更改/)
  assert.equal(await page.getByRole('slider').count(), 0)
  await page.screenshot({ path: resolve(evidence, '../ui/provider-error-light.png') })
  await render('savedNative')
  await provider('开发 API').click()
  assert.equal(await option('GPT-5.6 Terra').getAttribute('aria-disabled'), 'true')
  await page.getByText(/已有历史的 Codex 会话需要新建会话/).waitFor()
  await page.screenshot({ path: resolve(evidence, '../ui/saved-native-restriction-light.png'), animations: 'disabled' })
  await render('savedCcSwitch')
  await provider('备用 API').click()
  await option('GPT-5.5').click()
  await page.getByRole('slider').waitFor({ state: 'visible' })
  await reopen()
  await page.getByRole('button', { name: /官方.*客户端配置|Official.*client configuration/ }).click()
  assert.equal(await option('GPT-5.6 Sol').getAttribute('aria-disabled'), 'true')
  await page.getByText(/已有历史的 Codex 会话需要新建会话/).waitFor()
  assert.deepEqual(errors, [])
  await writeFile(resolve(evidence, 'model-picker-interactions.json'), JSON.stringify({
    evidence: 'Real renderer components with explicit fixture providers; no production IPC or paid model call',
    results, lockedExplained: true, saveFailureVisible: true, savedSourceRestrictionExplained: true, errors
  }, null, 2) + '\n')
  console.log(JSON.stringify(results))
} finally {
  await browser.close()
}
