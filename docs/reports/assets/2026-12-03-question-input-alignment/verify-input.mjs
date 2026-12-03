import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const evidence = import.meta.dirname
const { url } = JSON.parse(await readFile('.cache/fixtures/server.json', 'utf8'))
const viewport = { width: 1280, height: 900 }
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const result = {
  passed: false,
  viewport,
  scenarios: [],
  interactions: {},
  errors: [],
  resources: [],
  fixtureWarnings: []
}
const page = await browser.newPage({ viewport })
page.on('pageerror', (error) => result.errors.push(error.message))
page.on('console', (message) => {
  if (message.type() !== 'error') {
    return
  }
  if (message.location().url === `${url}/favicon.ico`) {
    result.fixtureWarnings.push({ message: message.text(), url: message.location().url })
    return
  }
  result.errors.push(message.text())
})
page.on('response', (response) => {
  if (response.status() >= 400) {
    result.resources.push({ url: response.url(), status: response.status() })
  }
})

async function render(name, theme) {
  await page.evaluate(
    ({ name, theme }) =>
      window.__tavroComponentFixtureHost.render(
        `native-chat/prompts/NativeChatQuestionCardInput:${name}`,
        theme
      ),
    { name, theme }
  )
  await page.waitForFunction(() => document.documentElement.dataset.fixtureState === 'ready')
}

async function metrics() {
  return page.locator('textarea').evaluate((field) => {
    const box = field.getBoundingClientRect()
    const container = field.parentElement.getBoundingClientRect()
    const marker = field.parentElement.querySelector('span').getBoundingClientRect()
    const style = getComputedStyle(field)
    const lineHeight = Number.parseFloat(style.lineHeight)
    return {
      height: box.height,
      lineHeight,
      fontSize: Number.parseFloat(style.fontSize),
      lineCenterOffset: box.top + lineHeight / 2 - (marker.top + marker.height / 2),
      blockCenterOffset: box.top + box.height / 2 - (marker.top + marker.height / 2),
      paddingTop: box.top - container.top,
      paddingBottom: container.bottom - box.bottom,
      scrollHeight: field.scrollHeight,
      clientHeight: field.clientHeight,
      focused: document.activeElement === field,
      disabled: field.disabled,
      value: field.value
    }
  })
}

try {
  await page.goto(`${url}/fixtures.html?worker=1`)
  await page.waitForFunction(() => Boolean(window.__tavroComponentFixtureHost))
  for (const theme of ['light', 'dark']) {
    for (const name of [
      'focused',
      'resting',
      'empty',
      'wrapped',
      'multiline',
      'note',
      'largeText',
      'submitting'
    ]) {
      await render(name, theme)
      const measurement = await metrics()
      const explicitMultiline = name === 'multiline'
      if (!explicitMultiline) {
        assert.ok(
          Math.abs(measurement.blockCenterOffset) < 0.5,
          `${theme}/${name} marker alignment`
        )
        assert.ok(Math.abs(measurement.paddingTop - measurement.paddingBottom) < 0.5)
      }
      if (!explicitMultiline && name !== 'wrapped') {
        assert.ok(Math.abs(measurement.height - measurement.lineHeight) < 0.5)
        assert.ok(Math.abs(measurement.lineCenterOffset) < 0.5)
      }
      assert.ok(measurement.scrollHeight <= measurement.clientHeight + 1)
      if (name === 'largeText') {
        assert.equal(measurement.fontSize, 20)
      }
      if (name === 'submitting') {
        assert.equal(measurement.disabled, true)
      }
      result.scenarios.push({ name, theme, ...measurement })
    }
  }

  await render('focused', 'light')
  const field = page.locator('textarea')
  const focusedHeight = (await metrics()).height
  await field.evaluate((element) => element.blur())
  assert.equal((await metrics()).height, focusedHeight)
  await field.focus()
  assert.equal((await metrics()).height, focusedHeight)
  result.interactions.stableFocusHeight = true
  await field.fill('第一行\n第二行')
  assert.equal(await field.inputValue(), '第一行 第二行')
  result.interactions.singleLinePaste = true
  await field.dispatchEvent('compositionstart', { data: '连接' })
  await field.press('Enter')
  assert.equal(await page.locator('[data-fixture-answer]').textContent(), '')
  await field.dispatchEvent('compositionend', { data: '连接' })
  await field.press('Enter')
  const submitted = JSON.parse(await page.locator('[data-fixture-answer]').textContent())
  assert.equal(submitted[0].other, '第一行 第二行')
  result.interactions.compositionAndEnter = true

  await render('note', 'light')
  await field.fill('补充说明')
  await field.press('Enter')
  const note = JSON.parse(await page.locator('[data-fixture-answer]').textContent())
  assert.equal(note[0].other, '补充说明')
  assert.deepEqual(note[0].indices, [0])
  result.interactions.optionAndNote = true

  await render('multiline', 'light')
  await field.fill('第一行')
  await field.press('End')
  await field.press('Enter')
  await field.press('A')
  assert.equal(await field.inputValue(), '第一行\nA')
  assert.equal(await page.locator('[data-fixture-answer]').textContent(), '')
  result.interactions.multilineEnter = true
  assert.deepEqual(result.errors, [])
  assert.deepEqual(result.resources, [])
  result.passed = true
} finally {
  await browser.close()
  result.browserClosed = true
  await writeFile(`${evidence}/input-check.json`, `${JSON.stringify(result, null, 2)}\n`)
  console.log(JSON.stringify(result))
}
