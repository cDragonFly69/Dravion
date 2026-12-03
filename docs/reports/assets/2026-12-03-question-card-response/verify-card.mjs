import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import {
  ensureFixtureServer,
  stopFixtureServer
} from '../../../../config/scripts/component-fixtures/fixture-server-client.mjs'

const phase = process.argv[2] ?? 'after'
const evidence = import.meta.dirname
const receipt = {
  phase,
  passed: false,
  synthetic: true,
  viewport: { width: 1000, height: 850 },
  checks: [],
  samples: {},
  errors: [],
  browserClosed: false,
  serverStopped: false
}
let browser
let server
try {
  server = await ensureFixtureServer()
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({
    viewport: receipt.viewport,
    locale: 'zh-CN',
    reducedMotion: 'reduce',
    serviceWorkers: 'block'
  })
  page.setDefaultTimeout(15_000)
  page.on('pageerror', (error) => receipt.errors.push(error.message))
  await page.route('**/*', (route) =>
    new URL(route.request().url()).origin === server.url ? route.continue() : route.abort()
  )
  await page.goto(`${server.url}/fixtures.html?worker=1`)
  await page.waitForFunction(() => Boolean(window.__tavroComponentFixtureHost))
  const render = async (name, theme = 'light') => {
    await page.evaluate(
      ([name, theme]) =>
        window.__tavroComponentFixtureHost.render(`native-chat/prompts/${name}`, theme),
      [name, theme]
    )
    await page.waitForFunction(() => document.documentElement.dataset.fixtureState === 'ready')
  }
  for (const theme of ['light', 'dark']) {
    await render('NativeChatQuestionCardInput:focused', theme)
    receipt.samples[theme] = await page.locator('textarea').evaluate((el) => {
      const field = getComputedStyle(el)
      const frame = getComputedStyle(el.parentElement)
      return {
        fieldBorder: field.borderWidth,
        fieldOutline: field.outlineStyle,
        fieldShadow: field.boxShadow,
        frameBorder: frame.borderWidth,
        frameOutline: frame.outlineStyle,
        frameOutlineOffset: frame.outlineOffset,
        frameShadow: frame.boxShadow,
        fontSize: field.fontSize,
        lineHeight: field.lineHeight
      }
    })
    await page
      .locator('#component-fixture-frame')
      .screenshot({ path: join(evidence, `${phase}-${theme}.png`), animations: 'disabled' })
  }
  for (const variant of ['wrapped', 'multiline', 'note', 'largeText']) {
    await render(`NativeChatQuestionCardInput:${variant}`)
    await page
      .locator('#component-fixture-frame')
      .screenshot({ path: join(evidence, `${phase}-${variant}.png`), animations: 'disabled' })
    const overflow = await page
      .locator('[data-native-chat-question-card]')
      .evaluate((el) => el.scrollWidth > el.clientWidth)
    assert.equal(overflow, false, `${variant} card must not overflow horizontally`)
  }
  await render('NativeChatQuestionCardInput:empty')
  const field = page.locator('textarea')
  await field.focus()
  await page.evaluate(() => {
    window.__questionInputSamples = []
    document.addEventListener(
      'input',
      (event) => {
        const start = performance.now()
        requestAnimationFrame(() =>
          window.__questionInputSamples.push({
            ms: performance.now() - start,
            text: event.target.value
          })
        )
      },
      { capture: true }
    )
  })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.start')
  await field.pressSequentially(
    'Checking question input responsiveness with a reasonably long answer.',
    { delay: 20 }
  )
  const { profile } = await cdp.send('Profiler.stop')
  writeFileSync(join(evidence, `${phase}-typing.cpuprofile`), JSON.stringify(profile))
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  )
  receipt.input = await page.evaluate(() => {
    const samples = window.__questionInputSamples.map((s) => s.ms).sort((a, b) => a - b)
    return {
      count: samples.length,
      medianMs: samples[Math.floor(samples.length / 2)],
      p95Ms: samples[Math.floor(samples.length * 0.95)],
      maxMs: samples.at(-1)
    }
  })
  await field.fill('中文回答，保留最后一个字')
  await field.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: '字' }))
    el.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, isComposing: true })
    )
  })
  assert.equal(await page.locator('[data-fixture-answer]').textContent(), '')
  await field.evaluate((el) =>
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '字' }))
  )
  await page.getByRole('button', { name: '发送', exact: true }).click()
  assert.deepEqual(JSON.parse(await page.locator('[data-fixture-answer]').textContent()), [
    { indices: [], other: '中文回答，保留最后一个字' }
  ])
  receipt.checks.push(
    'input retains the last character; IME Enter does not submit; explicit submit delivers the exact text'
  )
  await render('NativeChatQuestionCardInput:note')
  await page.locator('textarea').fill('保留选项及补充说明')
  await page.getByRole('button', { name: '发送', exact: true }).click()
  assert.deepEqual(JSON.parse(await page.locator('[data-fixture-answer]').textContent()), [
    { indices: [0], other: '保留选项及补充说明' }
  ])
  receipt.checks.push(
    'selected option and supplementary note are submitted together',
    'light/dark, narrow, multiline and 20px text fit without horizontal overflow'
  )
  await render('NativeChatQuestionCard:standard')
  const option = page.getByRole('button', { name: /Local/ })
  await option.click()
  assert.equal(await option.getAttribute('aria-pressed'), 'true')
  await page.locator('textarea').fill('An extra note')
  assert.equal(await option.getAttribute('aria-pressed'), 'true')
  await page
    .locator('#component-fixture-frame')
    .screenshot({ path: join(evidence, `${phase}-options.png`), animations: 'disabled' })
  receipt.checks.push('option feedback is immediate and typing preserves the selection')
  await render('NativeChatInteractiveCard:acknowledgedQuestion')
  await page.locator('textarea').fill('Keep the final character 字')
  await page.locator('textarea').press('Enter')
  assert.equal(
    await page.locator('[data-native-chat-question-card]').getAttribute('aria-busy'),
    'true'
  )
  assert.equal(await page.locator('[data-fixture-submissions]').textContent(), '1')
  assert.equal(await page.locator('[data-fixture-dismissed]').textContent(), 'false')
  assert.equal(await page.locator('textarea').isDisabled(), true)
  await page.getByRole('button', { name: 'Reject delivery', exact: true }).click()
  assert.equal(await page.locator('textarea').isDisabled(), false)
  assert.equal(await page.locator('textarea').inputValue(), 'Keep the final character 字')
  await page.locator('textarea').press('Enter')
  assert.equal(await page.locator('[data-fixture-submissions]').textContent(), '2')
  await page.getByRole('button', { name: 'Acknowledge delivery', exact: true }).click()
  assert.equal(await page.locator('[data-fixture-dismissed]').textContent(), 'true')
  receipt.checks.push(
    'real interactive card locks while acknowledgment is pending; rejection keeps text retryable; acceptance dismisses'
  )
  assert.deepEqual(receipt.errors, [])
  receipt.passed = true
} finally {
  if (browser) {
    await browser.close()
    receipt.browserClosed = true
  }
  if (server?.started) {
    await stopFixtureServer()
    receipt.serverStopped = true
  }
  writeFileSync(join(evidence, `${phase}-ui.json`), `${JSON.stringify(receipt, null, 2)}\n`)
}
console.log(JSON.stringify(receipt))
