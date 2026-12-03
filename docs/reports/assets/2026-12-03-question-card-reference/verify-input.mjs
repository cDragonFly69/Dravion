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
page.setDefaultTimeout(10000)
page.on('pageerror', (error) => result.errors.push(error.message))
page.on('console', (message) => {
  if (message.type() !== 'error') return
  if (message.location().url === `${url}/favicon.ico`) {
    result.fixtureWarnings.push(message.text())
  } else {
    result.errors.push(message.text())
  }
})
page.on('response', (response) => {
  if (response.status() >= 400 && response.url() !== `${url}/favicon.ico`) {
    result.resources.push({ url: response.url(), status: response.status() })
  }
})

async function render(component, name, theme = 'light') {
  await page.evaluate(
    ({ component, name, theme }) =>
      window.__tavroComponentFixtureHost.render(`native-chat/prompts/${component}:${name}`, theme),
    { component, name, theme }
  )
  await page.waitForFunction(() => document.documentElement.dataset.fixtureState === 'ready')
}

const reference = (name, theme) => render('NativeChatQuestionCardReference', name, theme)
const input = (name, theme) => render('NativeChatQuestionCardInput', name, theme)
const field = page.locator('textarea')
const card = page.locator('[data-native-chat-question-card]')
const send = page.getByRole('button', { name: '发送', exact: true })
const skip = page.getByRole('button', { name: '跳过', exact: true })
const options = card.locator('button[aria-pressed]')

async function answer() {
  await page.waitForFunction(() => document.querySelector('[data-fixture-answer]')?.textContent)
  return JSON.parse(await page.locator('[data-fixture-answer]').textContent())
}

async function measure() {
  return field.evaluate((element) => {
    const rect = element.getBoundingClientRect()
    const container = element.parentElement.getBoundingClientRect()
    const marker = element.parentElement.querySelector(':scope > svg').getBoundingClientRect()
    const actions = element.parentElement.querySelector(':scope > div').getBoundingClientRect()
    const style = getComputedStyle(element)
    const lineHeight = Number.parseFloat(style.lineHeight)
    return {
      height: rect.height,
      lineHeight,
      fontSize: Number.parseFloat(style.fontSize),
      lineCenterOffset: rect.top + lineHeight / 2 - (marker.top + marker.height / 2),
      blockCenterOffset: rect.top + rect.height / 2 - (marker.top + marker.height / 2),
      controlsBelow: actions.top >= rect.bottom,
      width: rect.width,
      contained: rect.left >= container.left && actions.right <= container.right,
      overflow: element.scrollHeight > element.clientHeight + 1,
      focused: document.activeElement === element,
      disabled: element.disabled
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
      await input(name, theme)
      const measurement = await measure()
      if (name !== 'multiline') {
        assert.ok(Math.abs(measurement.blockCenterOffset) < 0.5, `${theme}/${name} text alignment`)
      }
      if (!['wrapped', 'multiline'].includes(name)) {
        assert.ok(Math.abs(measurement.height - measurement.lineHeight) < 0.5)
      }
      assert.ok(measurement.contained)
      assert.equal(measurement.overflow, false)
      if (name === 'largeText') assert.equal(measurement.fontSize, 20)
      if (name === 'submitting') assert.equal(measurement.disabled, true)
      result.scenarios.push({ component: 'input', name, theme, ...measurement })
      await card.screenshot({
        path: `${evidence}/input-${name}-${theme}.png`,
        animations: 'disabled'
      })
    }
    await reference('reference', theme)
    await options.first().hover()
    await page.waitForFunction(
      () =>
        getComputedStyle(document.querySelector('button[aria-pressed] .lucide-arrow-right'))
          .opacity === '1'
    )
    const hover = await options.first().evaluate((button) => ({
      background: getComputedStyle(button.parentElement.parentElement).backgroundColor,
      arrowOpacity: getComputedStyle(button.querySelector('.lucide-arrow-right')).opacity
    }))
    assert.equal(hover.arrowOpacity, '1')
    assert.notEqual(hover.background, 'rgba(0, 0, 0, 0)')
    assert.equal(await send.isDisabled(), true)
    assert.equal(await skip.isVisible(), true)
    await card.screenshot({ path: `${evidence}/reference-${theme}.png`, animations: 'disabled' })
    result.scenarios.push({ component: 'reference', theme, hover, ...(await measure()) })
    await reference('narrow', theme)
    const narrow = await measure()
    assert.ok(narrow.controlsBelow && narrow.contained)
    assert.ok(narrow.width > 180)
    await card.screenshot({ path: `${evidence}/narrow-${theme}.png`, animations: 'disabled' })
    result.scenarios.push({ component: 'narrow', theme, ...narrow })
  }

  await input('focused')
  const focusedHeight = (await measure()).height
  await field.evaluate((element) => element.blur())
  assert.equal((await measure()).height, focusedHeight)
  await field.focus()
  assert.equal((await measure()).height, focusedHeight)
  await field.fill('第一行\n第二行')
  assert.equal(await field.inputValue(), '第一行 第二行')
  await field.dispatchEvent('compositionstart', { data: '连接' })
  await field.press('Enter')
  assert.equal(await page.locator('[data-fixture-answer]').textContent(), '')
  await field.dispatchEvent('compositionend', { data: '连接' })
  await field.press('Enter')
  assert.equal((await answer())[0].other, '第一行 第二行')
  result.interactions.inputFocusPasteAndIme = true

  await input('note')
  await field.fill('补充说明')
  await send.click()
  assert.deepEqual(await answer(), [{ indices: [0], other: '补充说明' }])
  result.interactions.optionAndNote = true

  await input('multiline')
  await field.fill('第一行')
  await field.press('End')
  await field.press('Enter')
  await field.press('A')
  assert.equal(await field.inputValue(), '第一行\nA')
  assert.equal(await page.locator('[data-fixture-answer]').textContent(), '')
  await send.click()
  assert.equal((await answer())[0].other, '第一行\nA')
  result.interactions.multilineEnterAndSend = true

  await reference('reference')
  await options.nth(1).click()
  assert.deepEqual(await answer(), [{ indices: [1], other: '' }])
  result.interactions.singleSelect = true

  await reference('reference')
  await card.focus()
  await card.press('3')
  assert.deepEqual(await answer(), [{ indices: [2], other: '' }])
  result.interactions.digitSelect = true

  await reference('reference')
  await skip.click()
  assert.equal(await page.locator('[data-fixture-cancelled]').textContent(), 'true')
  result.interactions.skip = true

  await reference('multiSelect')
  await options.first().click()
  await options.nth(2).click()
  await field.fill('请一起检查这两种情况')
  await card.screenshot({ path: `${evidence}/selected-and-note.png`, animations: 'disabled' })
  await send.click()
  assert.deepEqual(await answer(), [{ indices: [0, 2], other: '请一起检查这两种情况' }])
  result.interactions.multiSelectAndNote = true

  await reference('choicesOnly')
  assert.equal(await field.count(), 0)
  await options.first().click()
  await send.click()
  assert.deepEqual(await answer(), [{ indices: [0], other: '' }])
  result.interactions.choicesOnly = true

  await reference('steps')
  await options.first().click()
  await page.waitForFunction(() =>
    document
      .querySelector('[data-testid="native-chat-question-card-title"]')
      ?.textContent.includes('补充说明发生')
  )
  await page.getByRole('button', { name: '上一个问题', exact: true }).click()
  assert.equal(await options.first().getAttribute('aria-pressed'), 'true')
  await page.getByRole('button', { name: '下一个问题', exact: true }).click()
  await page.getByRole('button', { name: '跳过并提交', exact: true }).click()
  assert.deepEqual(await answer(), [
    { indices: [0], other: '' },
    { indices: [], other: '' }
  ])
  result.interactions.stepBackAndSkip = true

  await reference('requiredSteps')
  assert.equal(await skip.count(), 0)
  await page.getByRole('button', { name: '下一个问题', exact: true }).click()
  await field.fill('提交后才出现')
  await field.press('Enter')
  assert.equal(await page.locator('[data-fixture-answer]').textContent(), '')
  await page.waitForFunction(() => document.querySelectorAll('button[aria-pressed]').length === 3)
  await options.first().click()
  await page.waitForFunction(() => document.querySelector('textarea')?.value === '提交后才出现')
  await send.click()
  assert.deepEqual(await answer(), [
    { indices: [0], other: '' },
    { indices: [], other: '提交后才出现' }
  ])
  result.interactions.requiredSteps = true

  await render('NativeChatQuestionCard', 'previews')
  assert.ok(await page.locator('pre').first().isVisible())
  await field.fill('保持这个布局')
  await card.screenshot({ path: `${evidence}/preview.png`, animations: 'disabled' })
  result.interactions.preview = true

  await reference('dictation')
  await page.evaluate(() => {
    window.questionDictationEvents = []
    document.addEventListener('dictation:control', (event) => {
      window.questionDictationEvents.push({
        action: event.detail,
        textareaFocused: document.activeElement?.hasAttribute('data-native-chat-answer-field')
      })
    })
  })
  await page.getByRole('button', { name: '开始听写', exact: true }).click()
  const dictationEvents = await page.evaluate(() => window.questionDictationEvents)
  assert.deepEqual(dictationEvents, [{ action: 'toggle', textareaFocused: true }])
  const inserted = await page.evaluate(async () => {
    const { captureInsertionTarget, insertText } =
      await import('/src/components/dictation/dictation-insertion-target.ts')
    const target = captureInsertionTarget()
    return {
      kind: target?.kind,
      inserted: target && (await insertText('语音转写样本文字', target))
    }
  })
  assert.deepEqual(inserted, { kind: 'text', inserted: true })
  await send.click()
  assert.deepEqual(await answer(), [{ indices: [], other: '语音转写样本文字' }])
  result.interactions.dictationTargetAndInsertion = {
    events: dictationEvents,
    ...inserted,
    recordedAudio: false
  }
  assert.deepEqual(result.errors, [])
  assert.deepEqual(result.resources, [])
  result.passed = true
} catch (error) {
  result.error = String(error)
  throw error
} finally {
  await browser.close()
  result.browserClosed = true
  await writeFile(`${evidence}/input-check.json`, `${JSON.stringify(result, null, 2)}\n`)
  console.log(JSON.stringify(result))
}
