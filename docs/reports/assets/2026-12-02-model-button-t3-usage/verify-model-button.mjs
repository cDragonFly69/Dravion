import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, expect } from '@stablyai/playwright-test'
import { createServer } from 'vite'

const output = import.meta.dirname
const fixture = 'native-chat/session/options/controls/NativeChatSessionOptionPickers'
const viewport = { width: 620, height: 540 }
const checks = {
  passed: false,
  viewport,
  deviceScaleFactor: 1,
  states: {},
  interactions: [],
  errors: [],
  httpErrors: []
}
let server
let browser

try {
  server = await createServer({
    configFile: 'config/vite.fixtures.config.ts',
    clearScreen: false,
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, open: false, hmr: false }
  })
  await server.listen()
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`
  browser = await chromium.launch({
    headless: true,
    ...(process.env.TAVRO_FIXTURES_BROWSER
      ? { executablePath: process.env.TAVRO_FIXTURES_BROWSER }
      : { channel: 'chrome' }),
    args: ['--disable-background-networking']
  })
  checks.browser = browser.version()
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: 1,
    locale: 'en-US',
    reducedMotion: 'reduce',
    serviceWorkers: 'block'
  })
  page.setDefaultTimeout(10000)
  await page.route('**/*', (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort()
  )
  page.on('pageerror', (error) => checks.errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) {
      checks.httpErrors.push({ path: new URL(response.url()).pathname, status: response.status() })
    }
  })
  await page.goto(`${origin}/fixtures?worker=1`)
  await page.waitForFunction(() => Boolean(window.__tavroComponentFixtureHost))
  const trigger = page.locator('button[data-variant="model-picker"]')
  const frame = page.locator('#component-fixture-frame .native-chat-appearance')
  const panel = page.getByRole('dialog')
  const search = panel.getByRole('combobox')
  const fast = panel.locator('[data-option-id="serviceTier"] button')
  async function render(name, theme = 'dark') {
    await page.mouse.move(viewport.width - 1, viewport.height - 1)
    await page.evaluate(
      ([id, mode]) => window.__tavroComponentFixtureHost.render(id, mode),
      [`${fixture}:${name}`, theme]
    )
    await page.waitForFunction(() =>
      ['ready', 'error'].includes(document.documentElement.dataset.fixtureState)
    )
    const error = await page.locator('html').getAttribute('data-fixture-error')
    assert.equal(error, null)
    await expect(trigger).toBeVisible()
  }
  async function inspect(name, screenshot) {
    const state = await trigger.evaluate((button) => {
      const frame = button.closest('.native-chat-appearance').getBoundingClientRect()
      function box(element) {
        if (!element) {
          return null
        }
        const { x, y, width, height } = element.getBoundingClientRect()
        return { x: x - frame.x, y: y - frame.y, width, height }
      }
      const style = getComputedStyle(button)
      const title = button.querySelector('[data-model-trigger-name]')
      const detail = button.querySelector('[data-model-trigger-detail]')
      const meter = button.querySelector('[data-model-trigger-meter]')
      const bolt = button.querySelector('[data-model-trigger-fast]')
      return {
        frame: { width: frame.width, height: frame.height },
        box: box(button),
        picked: button.dataset.modelPicked,
        text: button.innerText.split('\n'),
        accessibleName: button.getAttribute('aria-label'),
        border: style.borderTopWidth,
        hasBackgroundImage: style.backgroundImage !== 'none',
        backgroundColor: style.backgroundColor,
        svgCount: button.querySelectorAll('svg').length,
        brand: box(button.querySelector('[data-model-brand]')),
        title: box(title),
        detail: box(detail),
        meter: box(meter),
        bars: meter
          ? [...meter.children].map((bar) => ({
              height: bar.getBoundingClientRect().height,
              opacity: getComputedStyle(bar).opacity
            }))
          : [],
        fast: bolt?.dataset.modelTriggerFast ?? null,
        bolt: box(bolt),
        separators: [...button.querySelectorAll('[data-model-trigger-status]')].map(box),
        arrow: box(button.querySelector('svg.lucide-chevron-down'))
      }
    })
    checks.states[name] = state
    if (screenshot) {
      await frame.screenshot({ path: join(output, screenshot), animations: 'disabled' })
    }
    return state
  }
  function assertPlain(state) {
    assert.equal(state.picked, 'false')
    assert.deepEqual(state.text, ['GPT-5.6 Sol'])
    assert.equal(state.border, '0px')
    assert.equal(state.hasBackgroundImage, false)
    assert.equal(state.backgroundColor, 'rgba(0, 0, 0, 0)')
    assert.equal(state.svgCount, 0)
  }
  for (const [name, story] of [
    ['default', 'triggerDefault'],
    ['reported', 'triggerReported']
  ]) {
    await render(story)
    assertPlain(await inspect(name, `model-button-${name}.png`))
  }
  for (const theme of ['dark', 'light']) {
    await render('triggerPicked', theme)
    const state = await inspect(`picked-${theme}`, `model-button-picked-${theme}.png`)
    assert.deepEqual(state.frame, { width: 264, height: 53 })
    assert.deepEqual(state.box, { x: 18, y: 6, width: 214, height: 36 })
    assert.deepEqual(state.text, ['GPT-5.6 Sol', 'OpenAI · Max'])
    assert.deepEqual(
      state.bars.map((bar) => Math.round(bar.height)),
      [3, 5, 7, 8, 10]
    )
    assert.ok(state.bars.every((bar) => bar.opacity === '1'))
    assert.equal(state.fast, 'on')
    assert.equal(state.separators.length, 2)
    assert.ok(
      state.title.x > state.brand.x &&
        state.meter.x > state.title.x &&
        state.bolt.x > state.meter.x &&
        state.arrow.x > state.bolt.x
    )
  }
  await render('triggerNarrow')
  const narrow = await inspect('narrow', 'model-button-narrow.png')
  assert.equal(narrow.frame.width, 200)
  assert.ok(narrow.box.width < 214 && narrow.box.x + narrow.box.width <= narrow.frame.width)
  assert.ok(narrow.arrow.x + narrow.arrow.width <= narrow.box.x + narrow.box.width)

  await render('triggerDefault')
  await trigger.press('ArrowDown')
  await expect(search).toBeFocused()
  await search.fill('astra')
  await expect(panel.getByRole('option').first()).toBeVisible()
  await search.press('Escape')
  await expect(search).toHaveValue('')
  await search.press('Escape')
  await expect(panel).toHaveCount(0)
  await expect(trigger).toBeFocused()
  assertPlain(await inspect('after-browsing'))
  checks.interactions.push(
    'ArrowDown focuses search. Searching, clearing and closing preserve the unpicked state.'
  )

  await page.keyboard.press('Space')
  await expect(search).toBeFocused()
  await search.fill('GPT-5.6 Sol')
  await expect(panel.getByRole('option').filter({ hasText: 'GPT-5.6 Sol' }).first()).toBeVisible()
  await search.press('Enter')
  await expect(trigger).toHaveAttribute('data-model-picked', 'true')
  await expect(trigger.locator('[data-model-trigger-name]')).toHaveText('GPT-5.6 Sol')
  await expect(fast).toHaveAttribute('aria-pressed', 'true')
  await fast.click()
  await expect(trigger.locator('[data-model-trigger-fast]')).toHaveAttribute(
    'data-model-trigger-fast',
    'off'
  )
  checks.interactions.push(
    'An explicit keyboard pick of the current default enables the capsule. Turning Fast off updates the trigger.'
  )
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await inspect('fast-off', 'model-button-fast-off.png')
  await trigger.click()
  await expect(panel).toBeVisible()
  await panel.getByRole('slider').press('Home')
  await expect(trigger.locator('[data-model-trigger-detail]')).toContainText('Minimal')
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  const reduced = await inspect('minimal')
  assert.deepEqual(
    reduced.bars.map((bar) => bar.opacity),
    ['1', '0.25', '0.25', '0.25', '0.25']
  )
  checks.interactions.push(
    'Changing reasoning to Minimal keeps five available levels and lights only the first bar.'
  )

  await render('noEffort')
  await trigger.click()
  await expect(panel).toBeVisible()
  await panel.getByRole('option').filter({ hasText: 'gpt-6.2-astra' }).first().click()
  await expect(trigger).toHaveAttribute('data-model-picked', 'true')
  const noCapabilities = await inspect('no-capabilities')
  assert.equal(noCapabilities.fast, null)
  assert.equal(noCapabilities.bars.length, 0)
  assert.equal(noCapabilities.text[1], 'OpenAI')
  checks.interactions.push(
    'A model without speed or reasoning capabilities has only its brand in the subtitle and neither status indicator.'
  )

  const touch = await browser.newPage({
    viewport: { width: 375, height: 600 },
    deviceScaleFactor: 1,
    hasTouch: true,
    reducedMotion: 'reduce',
    serviceWorkers: 'block'
  })
  await touch.route('**/*', (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort()
  )
  await touch.goto(`${origin}/fixtures?id=${fixture}:triggerPicked&theme=dark`)
  const touchTrigger = touch.locator('button[data-model-picked="true"]')
  await expect(touchTrigger).toBeVisible()
  const touchBox = await touchTrigger.boundingBox()
  assert.ok(touchBox.height >= 44)
  await touchTrigger.tap()
  await expect(touch.getByRole('combobox')).toBeVisible()
  checks.touch = { viewport: { width: 375, height: 600 }, trigger: touchBox }
  await touch.close()
  assert.deepEqual(checks.errors, [])
  assert.deepEqual(checks.httpErrors, [])

  const reference = await readFile(join(output, 'reference.png'))
  const actual = await readFile(join(output, 'model-button-picked-dark.png'))
  const comparison = await page.evaluate(
    async ([ref, result]) => {
      const images = await Promise.all(
        [ref, result].map(async (data) => {
          const image = new Image()
          image.src = `data:image/png;base64,${data}`
          await image.decode()
          return image
        })
      )
      const regions = {
        brand: [28, 12, 49, 36, 100],
        title: [52, 8, 140, 26, 100],
        detail: [52, 25, 140, 38, 73],
        meter: [140, 12, 165, 35, 100],
        bolt: [168, 12, 197, 36, 100],
        arrow: [202, 12, 225, 35, 100]
      }
      const bounds = images.map((image) => {
        const source = document.createElement('canvas')
        source.width = image.naturalWidth
        source.height = image.naturalHeight
        const buffer = source.getContext('2d')
        buffer.drawImage(image, 0, 0)
        const { data } = buffer.getImageData(0, 0, source.width, source.height)
        return Object.fromEntries(
          Object.entries(regions).map(([label, [x0, y0, x1, y1, threshold]]) => {
            let left = x1,
              top = y1,
              right = 0,
              bottom = 0
            for (let y = y0; y < y1; y++) {
              for (let x = x0; x < x1; x++) {
                const i = 4 * (source.width * y + x)
                if (Math.min(data[i], data[i + 1], data[i + 2]) <= threshold) {
                  continue
                }
                left = Math.min(x, left)
                top = Math.min(y, top)
                right = Math.max(x, right)
                bottom = Math.max(y, bottom)
              }
            }
            return [label, [left, top, right, bottom]]
          })
        )
      })
      const canvas = document.createElement('canvas')
      const scale = 3
      canvas.width = images[0].naturalWidth * scale
      canvas.height = (images[0].naturalHeight * scale + 30) * 2
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#17171c'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.font = '15px system-ui'
      ctx.fillStyle = '#eeeef0'
      ctx.imageSmoothingEnabled = false
      for (const [index, image] of images.entries()) {
        const y = index * (image.naturalHeight * scale + 30)
        ctx.fillText(index === 0 ? 'Reference' : 'Tavro', 12, y + 20)
        ctx.drawImage(image, 0, y + 30, image.naturalWidth * scale, image.naturalHeight * scale)
      }
      return { image: canvas.toDataURL('image/png').split(',')[1], bounds, regions }
    },
    [reference.toString('base64'), actual.toString('base64')]
  )
  const [referenceInkBounds, actualInkBounds] = comparison.bounds
  checks.pixelComparison = {
    coordinateOrder: 'left, top, right, bottom; inclusive at 1x',
    regionsAndMinRGBThresholds: comparison.regions,
    referenceInkBounds,
    actualInkBounds
  }
  for (const name of Object.keys(referenceInkBounds)) {
    assert.ok(
      actualInkBounds[name].every(
        (coordinate, i) => Math.abs(coordinate - referenceInkBounds[name][i]) <= 2
      ),
      `${name} alignment vs reference`
    )
  }
  await writeFile(
    join(output, 'model-button-comparison.png'),
    Buffer.from(comparison.image, 'base64')
  )
  checks.passed = true
} finally {
  await browser?.close()
  await server?.close()
  await writeFile(join(output, 'model-button-checks.json'), `${JSON.stringify(checks, null, 2)}\n`)
}
