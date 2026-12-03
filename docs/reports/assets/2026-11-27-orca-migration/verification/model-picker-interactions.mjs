import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(resolve(process.cwd(), 'package.json'))
const { chromium } = require('playwright-core')
const evidence = dirname(fileURLToPath(import.meta.url))
const { url } = JSON.parse(await readFile('.cache/fixtures/server.json', 'utf8'))
const browser = await chromium.launch({ headless: true, channel: 'chrome' })
const results = []
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(`${url}/fixtures.html?worker=1`)
  await page.waitForFunction(() => Boolean(window.__orcaComponentFixtureHost))
  for (const theme of ['light', 'dark']) {
    await page.evaluate((theme) => window.__orcaComponentFixtureHost.render('native-chat/session/options/controls/NativeChatModelRoutePicker:narrow', theme), theme)
    await page.waitForFunction(() => document.documentElement.dataset.fixtureState === 'ready')
    const dialog = page.getByRole('dialog')
    await dialog.waitFor({ state: 'visible' })
    const bounds = await dialog.boundingBox()
    assert(bounds && bounds.x >= 0 && bounds.x + bounds.width <= 360, 'Picker must fit the real 360px viewport')
    await page.screenshot({ path: resolve(evidence, `../ui/model-picker-360-${theme}.png`) })
    await page.getByRole('option', { name: 'GPT-5.6 Terra', exact: true }).click()
    await page.getByRole('button', { name: '开发 API', exact: true }).click()
    const slider = page.getByRole('slider', { name: /^(推理等级|Reasoning level)$/ })
    await slider.waitFor({ state: 'visible' })
    const before = await slider.getAttribute('aria-valuenow')
    await slider.focus()
    await page.keyboard.press('ArrowRight')
    const after = await slider.getAttribute('aria-valuenow')
    assert.equal(Number(after), Number(before) + 1)
    await page.screenshot({ path: resolve(evidence, `../ui/reasoning-360-${theme}.png`) })
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    const trigger = page.locator('button[aria-haspopup="dialog"]')
    assert.match(await trigger.innerText(), /GPT-5.6 Terra/)
    await trigger.focus()
    await page.keyboard.press('ArrowDown')
    await dialog.waitFor({ state: 'visible' })
    await page.getByRole('button', { name: '开发 API', exact: true }).click()
    await slider.waitFor({ state: 'visible' })
    assert.equal(await slider.getAttribute('aria-valuenow'), after)
    results.push({ theme, viewport: 360, fitsViewport: true, modelSelection: true, supplierSelection: true, reasoningKeyboardCommit: true, reopenPreservesChoice: true })
  }
  assert.deepEqual(errors, [])
  await writeFile(resolve(evidence, 'model-picker-interactions.json'), JSON.stringify({ evidence: 'Real renderer components with explicit fixture suppliers; no production IPC or paid provider call', results, errors }, null, 2) + '\n')
  console.log(JSON.stringify(results))
} finally {
  await browser.close()
}
