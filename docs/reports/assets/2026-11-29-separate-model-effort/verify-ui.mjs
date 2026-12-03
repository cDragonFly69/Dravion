import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'

const evidence = import.meta.dirname
const record = { passed: false, hidden: true, syntheticState: true, checks: [], errors: [] }
let vite
let browser
let page
try {
  vite = await createServer({
    configFile: 'config/vite.fixtures.config.ts', clearScreen: false, logLevel: 'warn',
    server: { port: 0, host: '127.0.0.1', open: false, hmr: false },
    plugins: [{ name: 'fixture-empty-favicon', configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url !== '/favicon.ico') return next()
        res.statusCode = 204
        res.end()
      })
    } }]
  })
  await vite.listen()
  browser = await chromium.launch({ headless: true, channel: 'chrome' })
  page = await browser.newPage({ viewport: { width: 1000, height: 760 }, deviceScaleFactor: 1 })
  page.setDefaultTimeout(12000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  const port = vite.httpServer.address().port
  await page.goto(`http://127.0.0.1:${port}/fixtures.html?worker=1`)
  await page.waitForFunction(() => Boolean(window.__orcaComponentFixtureHost))
  await page.evaluate(() => {
    window.__pickerSwitchEvents = []
    for (const type of ['pointerdown', 'click', 'focusin', 'focusout']) {
      document.addEventListener(type, (event) => {
        const element = event.target
        window.__pickerSwitchEvents.push({ type, tag: element.tagName, role: element.getAttribute('role'), label: element.getAttribute('aria-label'), text: element.textContent?.slice(0, 70) })
      }, { capture: true })
    }
    new MutationObserver((entries) => {
      for (const entry of entries) {
        const element = entry.target
        if (element.matches('[role="dialog"], button[aria-haspopup="dialog"]')) {
          window.__pickerSwitchEvents.push({ type: entry.attributeName, tag: element.tagName, label: element.getAttribute('aria-label'), state: element.getAttribute(entry.attributeName) })
        }
      }
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-state', 'aria-expanded'] })
  })
  const render = async (name, theme = 'dark') => {
    await page.evaluate(([id, mode]) => window.__orcaComponentFixtureHost.render(id, mode), [
      `native-chat/session/options/controls/NativeChatSessionOptionPickers:${name}`, theme
    ])
    await page.locator('#component-fixture-frame button[aria-haspopup="dialog"]').first().waitFor()
  }
  const triggers = () => page.locator('#component-fixture-frame button[aria-haspopup="dialog"]')
  const state = async () => JSON.parse(await page.locator('output[data-fixture-state]').getAttribute('data-fixture-state'))
  const checkState = async (expected) => {
    const actual = await state()
    assert.deepEqual(actual, expected)
  }
  for (const theme of ['dark', 'light']) {
    await render('native', theme)
    assert.equal(await triggers().count(), 2)
    assert.equal((await triggers().nth(0).textContent()).trim(), 'gpt-6.2-astra')
    assert.equal((await triggers().nth(1).textContent()).trim(), 'Max')
    await page.locator('#component-fixture-frame').screenshot({ path: `${evidence}/separate-${theme}.png` })
    await triggers().nth(1).click()
    assert.equal(await page.getByRole('combobox').count(), 0)
    const slider = page.getByRole('slider')
    await slider.waitFor()
    await slider.press('Home')
    await checkState([{ id: 'model', value: 'gpt-6.2-astra' }, { id: 'effort', value: 'low' }])
    await page.screenshot({ path: `${evidence}/effort-${theme}.png` })
    await page.keyboard.press('Escape')
    await triggers().nth(0).press('ArrowDown')
    await page.getByRole('option', { name: 'gpt-6-astra', exact: true }).click()
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    await checkState([{ id: 'model', value: 'gpt-6-astra' }, { id: 'effort', value: 'low' }])
    assert.equal(await page.getByRole('textbox', { name: 'Draft' }).inputValue(), 'Preserve this draft')
    await triggers().nth(1).press('ArrowDown')
    await slider.press('End')
    await checkState([{ id: 'model', value: 'gpt-6-astra' }, { id: 'effort', value: 'max' }])
    await triggers().nth(0).click()
    await page.getByRole('option', { name: 'gpt-6.2-astra', exact: true }).waitFor()
    assert.equal(await page.getByRole('dialog').count(), 1)
    assert.equal(await page.getByRole('slider').count(), 0)
    await page.screenshot({ path: `${evidence}/model-${theme}.png` })
    await page.keyboard.press('Escape')
    record.checks.push(`${theme}: independent model/effort, keyboard, preserved draft/other setting, one menu at a time`)
  }
  await render('narrow')
  const bounds = await triggers().evaluateAll((elements) => elements.map((element) => {
    const { x, y, width, height } = element.getBoundingClientRect()
    return { x, y, width, height }
  }))
  assert.equal(bounds.length, 2)
  assert.ok(bounds[0].x + bounds[0].width <= bounds[1].x)
  assert.ok(bounds.every((b) => b.width >= 32 && b.height >= 32))
  await triggers().nth(1).click()
  await page.getByRole('slider').waitFor()
  await page.screenshot({ path: `${evidence}/narrow.png` })
  await page.keyboard.press('Escape')
  record.checks.push('280px pane: separate nonoverlapping click targets, reasoning opens')
  await render('noEffort')
  assert.equal(await triggers().count(), 1)
  record.checks.push('Model without options: no fabricated reasoning control')
  await render('routed')
  const before = await state()
  await triggers().nth(1).click()
  await page.getByRole('slider').press('Home')
  const { effort: _effort, ...defaultRoute } = before
  await checkState(defaultRoute)
  await page.getByRole('slider').press('ArrowRight')
  await checkState({ ...defaultRoute, effort: 'low' })
  await page.keyboard.press('Escape')
  await triggers().nth(0).click()
  await page.getByRole('option', { name: 'gpt-6-astra', exact: true }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await checkState({ ...defaultRoute, model: 'gpt-6-astra', effort: 'low' })
  record.checks.push('CCS: effort/default writes preserve provider/model; model change retains supported effort')
  await render('locked')
  await triggers().nth(1).click()
  assert.equal(await page.getByRole('slider').getAttribute('aria-disabled'), 'true')
  record.checks.push('Busy route: reasoning remains read-only')
  await page.keyboard.press('Escape')
  await render('refused')
  const refusedBefore = await state()
  await triggers().nth(1).click()
  await page.getByRole('slider').press('Home')
  await page.getByRole('alert').filter({ hasText: 'Synthetic provider refusal' }).first().waitFor()
  assert.deepEqual(await state(), refusedBefore)
  record.checks.push('Provider refusal: error shown and previous route retained')
  for (const theme of ['dark', 'light']) {
    await page.evaluate(([id, mode]) => window.__orcaComponentFixtureHost.render(id, mode), [
      'native-chat/session/options/controls/NativeChatModelRoutePicker:geminiModels', theme
    ])
    const gemini = page.getByRole('toolbar').getByRole('button', { name: 'Gemini', exact: true })
    await gemini.click()
    assert.equal(await page.getByRole('button', { name: 'Gemini', exact: true }).count(), 1)
    assert.equal(await page.getByRole('option', { name: 'Sonnet', exact: true }).count(), 0)
    assert.equal(await page.getByRole('option').count(), 3)
    await page.getByRole('option', { name: 'gemini-4-neon', exact: true }).click()
    assert.equal(await page.getByRole('button', { name: 'Claude Code', exact: true }).getAttribute('aria-pressed'), 'true')
    assert.equal(await page.getByRole('button', { name: 'Any', exact: true }).getAttribute('aria-pressed'), 'true')
    assert.equal(await gemini.locator('img').count(), 1)
    await page.screenshot({ path: `${evidence}/gemini-rail-${theme}.png` })
    await gemini.click()
    await page.getByRole('option', { name: 'Sonnet', exact: true }).waitFor()
    record.checks.push(`${theme}: Gemini in left icon rail, filter toggle retains Claude client and Any source`)
  }
  assert.deepEqual(record.errors, [])
  record.passed = true
} catch (error) {
  record.failure = String(error)
  if (page) {
    record.shell = await page.locator('body').ariaSnapshot()
    record.switchEvents = await page.evaluate(() => window.__pickerSwitchEvents)
    await page.screenshot({ path: `${evidence}/failure.png` })
  }
  throw error
} finally {
  await browser?.close()
  await vite?.close()
  record.cleanup = { browserClosed: !browser?.isConnected(), viteClosed: !vite?.httpServer?.listening }
  await writeFile(`${evidence}/ui-result.json`, `${JSON.stringify(record, null, 2)}\n`)
  console.log(JSON.stringify(record))
}
