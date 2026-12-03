import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { chromium, expect } from '@stablyai/playwright-test'
import { createServer } from 'vite'

const evidence = import.meta.dirname
const record = { passed: false, checks: [], screenshots: [], errors: [], failedResources: [] }
let vite
let browser
try {
  vite = await createServer({ configFile: 'config/vite.fixtures.config.ts', clearScreen: false, logLevel: 'warn', server: { port: 0, host: '127.0.0.1', open: false, hmr: false } })
  await vite.listen()
  const origin = `http://127.0.0.1:${vite.httpServer.address().port}`
  browser = await chromium.launch({ headless: true, executablePath: process.env.TAVRO_FIXTURES_BROWSER, args: ['--disable-background-networking'] })
  const page = await browser.newPage({ viewport: { width: 663, height: 600 }, deviceScaleFactor: 1, locale: 'en-US', reducedMotion: 'reduce', serviceWorkers: 'block' })
  await page.route('**/*', (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  page.setDefaultTimeout(10000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  page.on('response', (response) => { if (response.status() >= 400) record.failedResources.push({ path: new URL(response.url()).pathname, status: response.status() }) })
  const state = async () => JSON.parse(await page.locator('output[data-fixture-state]').getAttribute('data-fixture-state'))
  const slider = () => page.getByRole('slider', { name: 'Thinking' })
  const frames = () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  async function load(name, theme = 'light') {
    await page.goto(`${origin}/fixtures?id=ui/effort-slider:${name}&theme=${theme}`)
    await expect(slider()).toBeAttached()
    await frames()
  }
  async function point(value) {
    const bounds = await page.locator(`[data-effort-level="${value}"]`).boundingBox()
    assert.ok(bounds)
    return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }
  }
  async function shot(name) {
    await page.screenshot({ path: `${evidence}/${name}.png` })
    record.screenshots.push(`${name}.png`)
  }
  for (const theme of ['light', 'dark']) {
    await load('interactive', theme)
    const high = await point('high')
    await page.mouse.click(high.x, high.y)
    assert.equal((await state()).value, 'high')
    await slider().press('Home')
    assert.equal((await state()).value, 'low')
    await slider().press('ArrowRight')
    assert.equal((await state()).value, 'medium')
    await slider().press('End')
    assert.equal((await state()).value, 'ultracode')
    await frames()
    await shot(`slider-${theme}`)
    const pixels = await page.locator('[data-slot="slider-track"] canvas').first().evaluate((canvas) => {
      const rgba = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      return Array.from(rgba).filter((value, index) => index % 4 === 3 && value > 0).length
    })
    assert.ok(pixels > 100, 'Ultracode renders the supplied pixel trail')
    await page.getByRole('button', { name: 'About effort' }).click()
    await expect(page.getByText('Higher effort gives the model more time to reason before answering.')).toBeVisible()
    record.checks.push({ name: `${theme}: pointer, keyboard, help, static reduced-motion trail`, paintedPixels: pixels })
  }

  await load('interactive')
  const high = await point('high')
  const ultra = await point('ultracode')
  await page.mouse.move(high.x, high.y)
  await page.mouse.down()
  await page.mouse.move(ultra.x, ultra.y, { steps: 8 })
  assert.deepEqual((await state()).writes, [])
  await expect(slider()).toHaveAttribute('aria-valuetext', 'Ultracode')
  await page.mouse.up()
  assert.deepEqual((await state()).writes, ['ultracode'])
  record.checks.push({ name: 'drag previews continuously and commits once on release' })

  await load('interactive')
  await page.mouse.move(high.x, high.y)
  await page.mouse.down()
  await page.mouse.move(ultra.x, ultra.y)
  await slider().press('Escape')
  await page.mouse.up()
  assert.deepEqual((await state()).writes, [])
  await expect(slider()).toHaveAttribute('aria-valuetext', 'Medium')
  await slider().press('ArrowRight')
  assert.deepEqual((await state()).writes, ['default'])
  record.checks.push({ name: 'Escape cancels the drag without saving' })

  await load('rejected')
  const rejectedHigh = await point('high')
  await page.mouse.click(rejectedHigh.x, rejectedHigh.y)
  assert.deepEqual((await state()).writes, ['high'])
  await expect(slider()).toHaveAttribute('aria-valuetext', 'Medium')
  record.checks.push({ name: 'controlled parent rejection restores confirmed selection' })

  await load('delayed')
  await slider().press('ArrowRight')
  await expect(slider()).toHaveAttribute('aria-disabled', 'true')
  await slider().press('End')
  assert.deepEqual((await state()).writes, ['default'])
  await expect.poll(async () => (await state()).value).toBe('default')
  record.checks.push({ name: '200ms persistence delay blocks duplicate changes' })

  await load('disabled')
  await expect(slider()).toHaveAttribute('aria-disabled', 'true')
  await slider().press('End')
  assert.deepEqual((await state()).writes, [])
  await expect(page.getByText('Read only')).toBeVisible()
  await expect(page.getByRole('button', { name: 'About effort' })).toBeDisabled()
  record.checks.push({ name: 'disabled slider and explanation preserve state' })

  await load('unlisted')
  await expect(slider()).toHaveAttribute('aria-valuetext', 'custom-level')
  await slider().press('Home')
  assert.equal((await state()).value, 'low')
  await page.getByRole('button', { name: 'External Low' }).click()
  await expect(slider()).toHaveAttribute('aria-valuetext', 'Low')
  record.checks.push({ name: 'unlisted values stay explicit and first available stop remains selectable' })

  await load('empty')
  await expect(slider()).toHaveAttribute('aria-disabled', 'true')
  await expect(page.getByText('No adjustable level')).toBeVisible()
  assert.equal(await page.locator('[data-effort-level]').count(), 0)
  record.checks.push({ name: 'empty model capabilities do not invent levels' })

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await load('interactive')
  const track = await page.locator('[data-slot="slider-track"]').boundingBox()
  const middle = { x: track.x + track.width * 0.37, y: track.y + track.height / 2 }
  await page.mouse.move(middle.x, middle.y)
  await page.mouse.down()
  await page.mouse.move(middle.x + 8, middle.y)
  await frames()
  const thumb = await page.locator('[data-slot="slider-track"] > span:last-child').boundingBox()
  assert.ok(Math.abs(thumb.x + thumb.width / 2 - middle.x - 8) < 1, 'visual thumb follows the pointer without snapping between stops')
  await page.mouse.up()
  await slider().press('End')
  await expect.poll(async () => {
    const knob = await page.locator('[data-slot="slider-track"] > span:last-child').boundingBox()
    return Math.abs(knob.x + knob.width / 2 - (track.x + track.width - 12))
  }).toBeLessThan(1)
  await shot('slider-animated')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await frames()
  const running = await page.locator('[data-slot="effort-slider"]').evaluate((root) => root.getAnimations({ subtree: true }).filter((animation) => animation.playState === 'running').length)
  assert.equal(running, 0)
  record.checks.push({ name: 'continuous pointer tracking, spring settlement and live reduced-motion change' })

  const menuFixture = 'native-chat/session/options/controls/NativeChatModelReference'
  for (const width of [320, 375, 663, 1440]) {
    await page.setViewportSize({ width, height: 600 })
    await page.goto(`${origin}/fixtures?id=${menuFixture}:reference&theme=${width === 1440 ? 'dark' : 'light'}`)
    await page.locator('button[data-size="model-picker"]:visible').click()
    await expect(slider()).toBeAttached()
    const bounds = await page.locator('[data-slot="popover-content"]').boundingBox()
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width)
    await slider().press('Home')
    assert.equal((await state()).effort, 'low')
    await page.keyboard.press('Escape')
    await expect(slider()).toHaveCount(0)
    await page.locator('button[data-size="model-picker"]:visible').click()
    await expect(slider()).toHaveAttribute('aria-valuetext', 'Low')
    if ([320, 663, 1440].includes(width)) await shot(`menu-${width}`)
    record.checks.push({ name: `shared chat/Code menu at ${width}px: persistence and reopen`, bounds })
  }
  await page.setViewportSize({ width: 663, height: 300 })
  await page.goto(`${origin}/fixtures?id=${menuFixture}:manyModels&theme=light`)
  await page.locator('button[data-size="model-picker"]:visible').click()
  await page.locator('[data-model-brand="openai"]').click()
  const bounds = await page.locator('[data-slot="popover-content"]').boundingBox()
  assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= 300)
  await expect(slider()).toBeInViewport()
  const scroll = await page.locator('[cmdk-list]').evaluate((list) => {
    const before = list.scrollTop
    list.scrollTop = list.scrollHeight
    return { before, after: list.scrollTop, height: list.clientHeight, total: list.scrollHeight }
  })
  assert.ok(scroll.total > scroll.height && scroll.after > scroll.before)
  await shot('menu-short')
  record.checks.push({ name: 'short viewport keeps model list scrollable and slider reachable', bounds, scroll })
  await page.setViewportSize({ width: 663, height: 600 })
  await load('interactive', 'dark')
  await slider().press('Home')
  await slider().press('ArrowRight')
  await frames()
  const shape = await page.locator('[data-slot="slider-track"]').evaluate(track => {
    const knob = track.querySelector('[data-effort-knob-surface]')
    return { fillWidth: parseFloat(getComputedStyle(track, '::before').width), knobWidth: knob.getBoundingClientRect().width, knobHeight: knob.getBoundingClientRect().height, ultra: track.hasAttribute('data-ultracode') }
  })
  assert.ok(shape.fillWidth > 12)
  assert.equal(shape.knobWidth, shape.knobHeight)
  assert.equal(shape.ultra, false)
  await shot('slider-medium-filled')
  record.checks.push({ name: 'round thumb, intermediate fill, highest-only effects', shape })
  for (const theme of ['light', 'dark']) {
    await page.setViewportSize({ width: 320, height: 600 })
    await page.goto(`${origin}/fixtures?id=sidebar/ProjectSessions:grouped&theme=${theme}`)
    await expect(page.locator('[data-worktree-card-sessions-only]')).toHaveCount(2)
    await expect(page.getByText('new-workspace', { exact: true })).toBeVisible()
    await expect(page.getByText('mola', { exact: true })).toHaveCount(0)
    await expect(page.getByText('Hello', { exact: true })).toBeVisible()
    await shot(`project-sessions-${theme}`)
    record.checks.push({ name: `${theme}: project sessions omit redundant workspace headers; empty workspace remains` })
  }
  assert.deepEqual(record.errors, [])
  assert.deepEqual(record.failedResources, [])
  record.passed = true
} catch (error) {
  record.failure = error.stack ?? String(error)
  process.exitCode = 1
} finally {
  await browser?.close()
  await vite?.close()
  record.cleanedUp = true
  await writeFile(`${evidence}/verification.json`, `${JSON.stringify(record, null, 2)}\n`)
  console.log(JSON.stringify(record))
}
