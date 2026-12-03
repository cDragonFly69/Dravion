import assert from 'node:assert/strict'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { chromium, expect } from '@stablyai/playwright-test'
import { PNG } from 'pngjs'
import { createServer } from 'vite'

const evidence = import.meta.dirname
const viewport = { width: 663, height: 421 }
const fixtureId = 'native-chat/session/options/controls/NativeChatModelReference'
const levels = ['Low', 'Medium', 'High', 'Max']
const rows = [
  ['Claude Opus 5', 'Deepest reasoning, long context'],
  ['Claude Sonnet 5', 'Agentic coding and tool use'],
  ['Claude Haiku 4.5', 'Quick drafts at low cost']
]
const expectedBounds = {
  trigger: { x: 218, y: 28, width: 186, height: 44 },
  panel: { x: 102, y: 81, width: 418, height: 294 },
  rail: { x: 103, y: 82, width: 56, height: 292 },
  search: { x: 159, y: 82, width: 360, height: 40 },
  track: { x: 262, y: 335, width: 245, height: 31 }
}
const regions = {
  trigger: [218, 28, 186, 44],
  rail: [103, 82, 56, 292],
  search: [159, 82, 360, 40],
  list: [159, 122, 360, 204],
  thinking: [159, 326, 360, 48]
}

function comparePixels(reference, rendered) {
  const baseline = PNG.sync.read(reference)
  const actual = PNG.sync.read(rendered)
  for (const { width, height } of [baseline, actual]) {
    assert.deepEqual({ width, height }, viewport)
  }
  return Object.fromEntries(
    Object.entries(regions).map(([label, [left, top, width, height]]) => {
      let totalDelta = 0
      let changed = 0
      for (let y = top; y < top + height; y++) {
        for (let x = left; x < left + width; x++) {
          const offset = (y * viewport.width + x) * 4
          const red = Math.abs(baseline.data[offset] - actual.data[offset])
          const green = Math.abs(baseline.data[offset + 1] - actual.data[offset + 1])
          const blue = Math.abs(baseline.data[offset + 2] - actual.data[offset + 2])
          totalDelta += red + green + blue
          changed += Number(Math.max(red, green, blue) > 16)
        }
      }
      return [
        label,
        {
          rectangle: { x: left, y: top, width, height },
          meanRgbChannelDelta: Number((totalDelta / (width * height * 3)).toFixed(2)),
          pixelsAbove16ChannelDeltaPercent: Number(((100 * changed) / (width * height)).toFixed(2))
        }
      ]
    })
  )
}

const record = {
  passed: false,
  node: process.version,
  viewport,
  deviceScaleFactor: 1,
  checks: [],
  errors: []
}
let vite
let browser
let page
try {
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
    executablePath: process.env.TAVRO_FIXTURE_CHROMIUM,
    chromiumSandbox: true,
    args: ['--disable-background-networking']
  })
  page = await browser.newPage({ viewport, deviceScaleFactor: 1, locale: 'en-US', serviceWorkers: 'block' })
  await page.route('**/*', (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  page.setDefaultTimeout(10000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  await page.goto(`${origin}/fixtures.html?worker=1`)
  await page.waitForFunction(() => Boolean(window.__orcaComponentFixtureHost))

  const trigger = () => page.getByRole('button', { name: /^Model (Grok|Claude)/ })
  const panel = () => page.getByRole('dialog')
  const brand = (name) =>
    panel()
      .getByRole('button', { name, exact: true })
      .or(panel().getByRole('tab', { name, exact: true }))
  const option = (label) => panel().getByRole('option').filter({ hasText: label })
  const slider = () => panel().getByRole('slider')
  const state = async () =>
    JSON.parse(await page.locator('output[data-fixture-state]').getAttribute('data-fixture-state'))
  const render = async (theme, name = 'reference', size = viewport) => {
    await page.setViewportSize(size)
    await page.evaluate(
      ([id, theme]) => window.__orcaComponentFixtureHost.render(id, theme),
      [`${fixtureId}:${name}`, theme]
    )
    await expect(trigger()).toHaveAccessibleName(/Grok 4\.6.*Low/)
    await trigger().click()
    await expect(
      panel().getByRole('combobox', { name: 'Search models', exact: true })
    ).toBeVisible()
    await brand('Anthropic').click()
    await page.mouse.move(size.width - 2, size.height - 2)
    await expect(page.getByRole('tooltip')).toHaveCount(0)
    await expect(panel().getByRole('option')).toHaveCount(rows.length)
    for (const [label, description] of rows) {
      await expect(option(label).getByText(description, { exact: true })).toBeVisible()
    }
    await expect(slider()).toHaveAttribute('aria-valuetext', 'Low')
    await page.evaluate(async () => {
      await document.fonts.ready
    })
  }
  const screenshot = (name) =>
    page.screenshot({ path: `${evidence}/${name}.png`, animations: 'disabled' })
  const close = async () => {
    await page.keyboard.press('Escape')
    await expect(panel()).toBeHidden()
  }
  const trackPoint = async (index) => {
    const segment = panel().locator(`[data-effort-level="${levels[index].toLowerCase()}"]`)
    const box = await segment.boundingBox()
    assert.ok(box)
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  const verifyPointer = async () => {
    const model = 'claude-sonnet-5'
    const search = panel().getByRole('combobox', { name: 'Search models', exact: true })
    await search.fill('Gemini 3.8 Flash')
    await expect(option('Gemini 3.8 Flash')).toBeVisible()
    await search.clear()
    await option('Claude Sonnet 5').click()
    await expect.poll(state).toEqual({ model, effort: 'low' })
    for (const index of [0, 1, 2, 3, 3, 2, 1, 0]) {
      const { x, y } = await trackPoint(index)
      await page.mouse.click(x, y)
      await expect.poll(state).toEqual({ model, effort: levels[index].toLowerCase() })
      await expect(slider()).toHaveAttribute('aria-valuetext', levels[index])
    }
    for (const [start, end] of [
      [0, 3],
      [3, 1]
    ]) {
      const before = await state()
      const from = await trackPoint(start)
      const to = await trackPoint(end)
      await page.mouse.move(from.x, from.y)
      await page.mouse.down()
      await page.mouse.move(to.x, to.y, { steps: 12 })
      await expect(slider()).toHaveAttribute('aria-valuetext', levels[end])
      assert.deepEqual(await state(), before, 'Pointer drag must preview until release')
      await page.mouse.up()
      await expect.poll(state).toEqual({ model, effort: levels[end].toLowerCase() })
    }
    await close()
    await expect(trigger()).toHaveAccessibleName(/Claude Sonnet 5.*Medium/)
    await trigger().click()
    await expect(option('Claude Sonnet 5')).toHaveAttribute('aria-current', 'true')
    await expect(slider()).toHaveAttribute('aria-valuetext', 'Medium')
    await close()
  }

  for (const theme of ['light', 'dark']) {
    await render(theme)
    const image = await screenshot(`rendered-${theme}`)
    const actualBounds = {
      trigger: await trigger().boundingBox(),
      panel: await panel().boundingBox(),
      rail: await panel().getByRole('toolbar', { name: 'AI providers' }).boundingBox(),
      search: await panel().locator('[data-cmdk-input-wrapper]').boundingBox(),
      track: await panel().locator('[data-slot="slider-track"]').boundingBox()
    }
    if (theme === 'light') {
      record.geometry = Object.fromEntries(
        Object.entries(expectedBounds).map(([name, reference]) => {
          const rendered = actualBounds[name]
          assert.ok(rendered)
          const delta = Object.fromEntries(
            Object.keys(reference).map((key) => [key, rendered[key] - reference[key]])
          )
          return [name, { reference, rendered, delta }]
        })
      )
      record.pixelComparison = comparePixels(await readFile(`${evidence}/reference.png`), image)
    }
    await verifyPointer()
    record.checks.push(
      `${theme}: Anthropic rows, cross-brand search, model click, four stops, drag preview and commit, and reopen`
    )
  }

  await render('light', 'narrow', { width: 320, height: viewport.height })
  const narrowPanel = await panel().boundingBox()
  assert.ok(narrowPanel.x >= 0 && narrowPanel.x + narrowPanel.width <= 320)
  await screenshot('rendered-narrow')
  await verifyPointer()
  record.checks.push('320 px: panel within viewport with working model and Thinking controls')
  for (const { delta } of Object.values(record.geometry)) {
    assert.ok(
      Object.values(delta).every((value) => Math.abs(value) <= 1),
      'Reference bounds differ by over 1 px'
    )
  }
  assert.deepEqual(record.errors, [])
  await rm(`${evidence}/reference-failure.png`, { force: true })
  record.passed = true
} catch (error) {
  record.failure = String(error)
  if (page) {
    record.shell = await page.locator('body').ariaSnapshot()
    await page.screenshot({ path: `${evidence}/reference-failure.png` })
  }
  throw error
} finally {
  await Promise.allSettled([browser?.close(), vite?.close()])
  record.cleanup = {
    browserClosed: !browser?.isConnected(),
    viteClosed: !vite?.httpServer?.listening
  }
  await writeFile(`${evidence}/reference-result.json`, `${JSON.stringify(record, null, 2)}\n`)
  console.log(JSON.stringify(record))
}
