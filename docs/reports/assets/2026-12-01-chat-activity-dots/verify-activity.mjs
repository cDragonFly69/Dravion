import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { chromium, expect } from '@stablyai/playwright-test'
import { createServer } from 'vite'

const evidence = import.meta.dirname
const record = { passed: false, checks: [], screenshots: [], performance: {}, errors: [], failedResources: [] }
const fixture = 'native-chat/messages/reasoning/NativeChatTurnActivityLine'
let browser
let vite
try {
  vite = await createServer({ configFile: 'config/vite.fixtures.config.ts', clearScreen: false, logLevel: 'warn', server: { port: 0, host: '127.0.0.1', open: false, hmr: false } })
  await vite.listen()
  const origin = `http://127.0.0.1:${vite.httpServer.address().port}`
  browser = await chromium.launch({ headless: true, executablePath: process.env.TAVRO_FIXTURES_BROWSER, args: ['--disable-background-networking'] })
  const page = await browser.newPage({ viewport: { width: 720, height: 480 }, deviceScaleFactor: 2, locale: 'en-US', reducedMotion: 'no-preference', serviceWorkers: 'block' })
  page.setDefaultTimeout(10000)
  await page.route('**/*', (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  page.on('pageerror', (error) => record.errors.push(error.message))
  page.on('response', (response) => { if (response.status() >= 400) record.failedResources.push({ path: new URL(response.url()).pathname, status: response.status() }) })
  const dots = () => page.locator('[data-native-chat-activity-dots]')
  const line = () => page.locator('[data-native-chat-turn-activity]')
  const countAnimations = () => dots().evaluate((element) => element.getAnimations({ subtree: true }).length)
  const frames = () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  async function load(name = 'interactive', theme = 'light') {
    await page.goto(`${origin}/fixtures?id=${fixture}:${name}&theme=${theme}`)
    await expect(page.locator('[data-activity-preview]')).toBeVisible()
    await frames()
  }
  async function shot(name) {
    await page.screenshot({ path: `${evidence}/${name}.png` })
    record.screenshots.push(`${name}.png`)
  }
  for (const theme of ['light', 'dark']) {
    await load('interactive', theme)
    await expect(line()).toHaveText('Working…')
    await expect(dots()).toHaveAttribute('aria-hidden', 'true')
    await expect(line()).toHaveAttribute('aria-live', 'polite')
    await expect(line().locator('.loading-spinner')).toHaveCount(0)
    await expect.poll(countAnimations).toBe(3)
    await shot(`waiting-${theme}`)
    await page.getByRole('button', { name: 'Think', exact: true }).click()
    await expect(line()).toHaveText('Thinking')
    await line().getByRole('button').focus()
    await page.keyboard.press('Enter')
    await expect(line().getByRole('button')).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByText('Checking the supplied files before answering.')).toBeVisible()
    await shot(`thinking-${theme}`)
    await page.keyboard.press('Space')
    await expect(line().getByRole('button')).toHaveAttribute('aria-expanded', 'false')
    await page.getByRole('button', { name: 'Activity', exact: true }).click()
    await expect(line()).toHaveText('Reading the project files')
    await page.getByRole('button', { name: 'Stop', exact: true }).click()
    await expect(line()).toHaveText('Stopping…')
    await page.getByRole('button', { name: 'Finish', exact: true }).click()
    await expect(dots()).toHaveCount(0)
    record.checks.push(`${theme}: state labels, stop priority, keyboard disclosure, live region, decorative dots and unmount`)
  }

  await load()
  const animation = await dots().evaluate((element) => element.getAnimations({ subtree: true }).map((animation) => ({ name: animation.animationName, startTime: animation.startTime, frames: animation.effect.getKeyframes(), timing: animation.effect.getTiming() })))
  record.animation = animation
  assert.equal(animation.length, 3)
  assert.ok(animation.every((entry) => entry.startTime === 0 && entry.timing.duration === 2000 && entry.frames.every((frame) => frame.easing === 'ease-in-out')))
  assert.deepEqual(animation.map((entry) => entry.timing.delay), [0, 200, 400])
  for (const entry of animation) for (const keyframe of entry.frames) {
    assert.deepEqual(Object.keys(keyframe).filter((key) => !['offset', 'computedOffset', 'easing', 'composite'].includes(key)), ['opacity'])
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(countAnimations).toBe(0)
  await expect(line()).toHaveText('Working…')
  await shot('reduced-motion')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(countAnimations).toBe(3)

  await dots().evaluate((element) => { element.style.transform = 'translateY(2000px)' })
  await expect(dots()).toHaveAttribute('data-animation-offscreen', '')
  await expect.poll(countAnimations).toBe(0)
  await dots().evaluate((element) => { element.style.removeProperty('transform') })
  await expect.poll(countAnimations).toBe(3)
  await line().evaluate((element) => { element.setAttribute('data-row-offscreen', '') })
  await expect.poll(countAnimations).toBe(0)
  await line().evaluate((element) => { element.removeAttribute('data-row-offscreen') })
  await expect.poll(countAnimations).toBe(3)

  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(dots()).toHaveAttribute('data-window-hidden', '')
  await expect.poll(countAnimations).toBe(0)
  await page.evaluate(() => {
    delete document.visibilityState
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect.poll(countAnimations).toBe(3)
  record.checks.push('opacity-only synchronized CSS animation; live reduced motion, real offscreen intersection, virtual-row offscreen and simulated window visibility stop and resume')

  await page.setViewportSize({ width: 320, height: 480 })
  await load('narrow')
  await page.getByRole('button', { name: 'Activity', exact: true }).click()
  const bounds = await line().boundingBox()
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 320)
  await shot('narrow-320')
  record.checks.push('320px viewport preserves the fixed-size mark and status text without horizontal overflow')

  await page.setViewportSize({ width: 720, height: 480 })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  for (const name of ['spinnerBaseline', 'interactive']) {
    await load(name)
    const selector = name === 'spinnerBaseline' ? '.loading-spinner' : '[data-native-chat-activity-dots]'
    await page.waitForTimeout(2200)
    const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(({ name, value }) => [name, value]))
    const before = await metric()
    await page.waitForTimeout(2200)
    const after = await metric()
    const delta = Object.fromEntries(['LayoutCount', 'RecalcStyleCount', 'ScriptDuration', 'TaskDuration'].map((key) => [key, after[key] - before[key]]))
    const frames = await page.locator(selector).evaluate((element) => new Promise((resolve) => {
      const states = []
      const positions = new Set()
      const started = performance.now()
      function sample(time) {
        const children = element.querySelectorAll('span')
        const state = children.length ? Array.from(children, (child) => getComputedStyle(child).opacity).join(',') : getComputedStyle(element).transform
        states.push({ time, state })
        const box = element.getBoundingClientRect()
        if (children.length) positions.add([box.x, box.y, box.width, box.height].join(','))
        if (time - started < 2000) requestAnimationFrame(sample)
        else resolve({ durationMs: time - started, samples: states.length, uniqueStates: new Set(states.map(({ state }) => state)).size, distinctBounds: positions.size })
      }
      requestAnimationFrame(sample)
    }))
    record.performance[name] = { idleWindowMs: 2200, delta, sampledAnimation: frames }
    if (name === 'interactive') {
      assert.equal(delta.LayoutCount, 0, 'No animation-induced layout during the idle measurement')
      assert.equal(frames.distinctBounds, 1, 'The dot container never changes geometry')
      assert.ok(frames.uniqueStates > 40, 'The opacity wave has smooth intermediate states')
    }
  }
  assert.ok(record.performance.interactive.sampledAnimation.uniqueStates > record.performance.spinnerBaseline.sampledAnimation.uniqueStates * 2)
  record.checks.push('same browser compares old stepped rotation with continuous opacity samples; separate idle CDP window measures layout and script work')
  await cdp.detach()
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
