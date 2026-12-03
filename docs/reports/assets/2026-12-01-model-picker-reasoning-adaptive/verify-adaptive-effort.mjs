import assert from 'node:assert/strict'
import { rm, writeFile } from 'node:fs/promises'
import { chromium, expect } from '@stablyai/playwright-test'
import { createServer } from 'vite'

const evidence = import.meta.dirname
const record = {
  timestamp: new Date().toISOString(),
  passed: false,
  evidenceKind:
    'Production renderer components with synthetic provider model catalogs; no live provider calls or model inference.',
  checks: [],
  errors: [],
  consoleErrors: []
}
let vite
let browser
let page

try {
  await rm(`${evidence}/failure.png`, { force: true })
  vite = await createServer({
    configFile: 'config/vite.fixtures.config.ts',
    clearScreen: false,
    logLevel: 'warn',
    server: { port: 0, host: '127.0.0.1', open: false, hmr: false }
  })
  await vite.listen()
  const origin = `http://127.0.0.1:${vite.httpServer.address().port}`
  browser = await chromium.launch({
    headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--disable-background-networking']
  })
  page = await browser.newPage({
    viewport: { width: 760, height: 820 },
    deviceScaleFactor: 1,
    locale: 'en-US',
    reducedMotion: 'reduce',
    serviceWorkers: 'block'
  })
  page.setDefaultTimeout(10_000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') record.consoleErrors.push(message.text())
  })
  await page.route('**/*', (requestRoute) => {
    const url = new URL(requestRoute.request().url())
    return url.origin === origin || url.protocol === 'data:'
      ? requestRoute.continue()
      : requestRoute.abort()
  })

  async function openSlider(fixture, theme, count, name, width = 760) {
    const fixtureId = `native-chat/session/options/controls/NativeChatSessionOptionPickers:${fixture}`
    await page.setViewportSize({ width, height: 820 })
    await page.goto(`${origin}/fixtures?${new URLSearchParams({ id: fixtureId, theme })}`)
    await page.evaluate(() => document.fonts.ready)
    const trigger = page.locator('button[aria-label^="Model "]')
    await expect(trigger).toBeVisible()
    await trigger.click()
    const card = page.locator('[data-option-id="effort"] [data-slot="effort-slider"]')
    await expect(card).toBeVisible()
    await expect(page.getByRole('slider')).toBeVisible()
    const values = await page
      .locator('[data-option-id="effort"] [data-effort-level]')
      .evaluateAll((stops) => stops.map((stop) => stop.getAttribute('data-effort-level')))
    assert.equal(values.length, count + 1, `${name} has a default plus its declared levels`)
    assert.equal(values.filter((value) => value === 'default').length, 1)
    const cardBox = await card.boundingBox()
    const trackBox = await card.locator('[data-slot="slider-track"]').boundingBox()
    const menuBox = await page.getByRole('dialog').boundingBox()
    assert.ok(cardBox && trackBox && menuBox)
    assert.ok(cardBox.width > 200, `${name} slider stays wide enough for its levels`)
    assert.ok(cardBox.width <= 288, `${name} slider stays within the compact width`)
    assert.equal(trackBox.height, 24, `${name} slider track is 24 pixels high`)
    assert.ok(
      cardBox.x >= menuBox.x - 1 && cardBox.x + cardBox.width <= menuBox.x + menuBox.width + 1,
      `${name} slider remains inside the model menu`
    )
    await page.screenshot({ path: `${evidence}/${name}-${theme}.png` })
    return { values, slider: page.getByRole('slider') }
  }

  const gpt = await openSlider('routedEffortSlider', 'light', 6, 'gpt-six-levels')
  assert.deepEqual(gpt.values, ['low', 'medium', 'high', 'default', 'xhigh', 'max', 'ultra'])
  await gpt.slider.focus()
  await gpt.slider.press('Home')
  await expect
    .poll(
      async () =>
        JSON.parse(
          await page.locator('output[data-fixture-state]').getAttribute('data-fixture-state')
        ).effort
    )
    .toBe('low')
  await gpt.slider.press('End')
  await expect
    .poll(
      async () =>
        JSON.parse(
          await page.locator('output[data-fixture-state]').getAttribute('data-fixture-state')
        ).effort
    )
    .toBe('ultra')
  record.checks.push(
    'A six-level GPT catalog renders six declared levels plus Default directly in the menu; keyboard Home and End save only the first and last declared levels.'
  )
  await openSlider('routedEffortSlider', 'light', 6, 'gpt-six-levels-narrow', 320)
  record.checks.push('The centered slider fits its model menu at a 320-pixel viewport.')

  const deepseek = await openSlider('deepseekEffortSlider', 'light', 3, 'deepseek-three-levels')
  assert.deepEqual(deepseek.values, ['low', 'default', 'high', 'max'])
  await deepseek.slider.focus()
  await deepseek.slider.press('End')
  await expect
    .poll(
      async () =>
        JSON.parse(
          await page.locator('output[data-fixture-state]').getAttribute('data-fixture-state')
        ).effort
    )
    .toBe('max')
  await openSlider('deepseekEffortSlider', 'dark', 3, 'deepseek-three-levels')
  record.checks.push(
    'A three-level DeepSeek catalog renders only Low, High and Max plus Default; its last level commits as max in the dark theme too.'
  )

  const claude = await openSlider('claudeEffortSlider', 'light', 2, 'claude-two-levels')
  assert.deepEqual(claude.values, ['low', 'default', 'high'])
  await claude.slider.focus()
  await claude.slider.press('End')
  await expect
    .poll(
      async () =>
        JSON.parse(
          await page.locator('output[data-fixture-state]').getAttribute('data-fixture-state')
        ).effort
    )
    .toBe('high')
  record.checks.push(
    'A two-level Claude catalog renders only Low and High plus Default; its last level commits as high.'
  )

  assert.deepEqual(record.errors, [])
  assert.deepEqual(record.consoleErrors, [])
  record.passed = true
} catch (error) {
  record.failure = String(error.stack ?? error)
  if (page) {
    record.visibleText = await page
      .locator('body')
      .innerText()
      .catch(() => '')
    await page.screenshot({ path: `${evidence}/failure.png`, fullPage: true }).catch(() => {})
  }
  throw error
} finally {
  await browser?.close()
  await vite?.close()
  await writeFile(`${evidence}/verification.json`, `${JSON.stringify(record, null, 2)}\n`)
}
