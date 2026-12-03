import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium, expect } from '@stablyai/playwright-test'
import { createServer } from 'vite'

const evidence = import.meta.dirname
const fixture = 'native-chat/session/options/controls/NativeChatModelReference'
const record = { passed: false, checks: [], screenshots: [], errors: [], failedResources: [] }
let vite
let browser
try {
  await mkdir(evidence, { recursive: true })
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
    executablePath: process.env.TAVRO_FIXTURES_BROWSER,
    args: ['--disable-background-networking']
  })
  const page = await browser.newPage({
    viewport: { width: 663, height: 500 },
    deviceScaleFactor: 1,
    locale: 'en-US',
    reducedMotion: 'reduce',
    serviceWorkers: 'block'
  })
  await page.route('**/*', (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort()
  )
  page.setDefaultTimeout(10000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) {
      record.failedResources.push({
        path: new URL(response.url()).pathname,
        status: response.status()
      })
    }
  })
  await page.goto(`${origin}/fixtures.html?worker=1`)
  await page.waitForFunction(() => Boolean(window.__tavroComponentFixtureHost))
  const panel = page.getByRole('dialog')
  const search = () => panel.getByRole('combobox', { name: 'Search models', exact: true })
  const trigger = () => page.getByRole('button', { name: /^Model / })
  const brand = (id) => panel.locator(`[data-model-brand="${id}"]`)
  const option = (name) => panel.getByRole('option').filter({ hasText: name })
  const radio = (name) => panel.getByRole('radio', { name, exact: true })
  const state = async () =>
    JSON.parse(await page.locator('output[data-fixture-state]').getAttribute('data-fixture-state'))
  const render = async (
    name = 'reference',
    theme = 'light',
    size = { width: 663, height: 500 }
  ) => {
    await page.setViewportSize(size)
    await page.evaluate(
      ([id, theme]) => window.__tavroComponentFixtureHost.render(id, theme),
      [`${fixture}:${name}`, theme]
    )
    await trigger().click()
    await expect(search()).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
  }
  const shot = async (name) => {
    await page.mouse.move(1, 1)
    await page.screenshot({ path: `${evidence}/${name}.png`, animations: 'disabled' })
    record.screenshots.push(`${name}.png`)
  }
  const checkBounds = async (size) => {
    const bounds = await panel.boundingBox()
    assert.ok(bounds)
    assert.ok(bounds.x >= 0 && bounds.y >= 0)
    assert.ok(bounds.x + bounds.width <= size.width + 1)
    assert.ok(bounds.y + bounds.height <= size.height + 1)
    assert.ok(bounds.width <= 418, `Menu must remain compact: ${bounds.width}`)
    const overflow = await panel.evaluate(
      (element) => element.scrollWidth > element.clientWidth + 1
    )
    assert.equal(overflow, false)
    return bounds
  }

  for (const theme of ['light', 'dark']) {
    await render('reference', theme)
    await expect(brand('xai')).toHaveAttribute('aria-pressed', 'true')
    await brand('anthropic').click()
    for (const name of ['Claude Opus 5', 'Claude Sonnet 5', 'Claude Haiku 4.5']) {
      await expect(option(name)).toBeVisible()
    }
    await expect(option('GPT-5.6 Sol')).toHaveCount(0)
    await option('Claude Sonnet 5').click()
    await expect.poll(state).toEqual({ model: 'claude-sonnet-5', effort: 'max' })
    await expect(option('Claude Sonnet 5')).toHaveAttribute('aria-current', 'true')
    await shot(`picker-${theme}`)
    record.checks.push({
      name: `${theme}: compact provider list`,
      bounds: await checkBounds({ width: 663, height: 500 })
    })

    await search().fill('Gemini')
    await expect(option('Gemini 3.8 Flash')).toBeVisible()
    await search().press('Enter')
    await expect.poll(state).toEqual({ model: 'gemini-3.8-flash', effort: 'max' })
    await panel.getByRole('button', { name: 'Clear search', exact: true }).click()
    await expect(search()).toHaveValue('')
    await search().fill('https://no-such-model.invalid')
    await expect(panel.getByText('No models match your search.')).toBeVisible()
    await search().press('Escape')
    await expect(search()).toBeVisible()
    await expect(search()).toHaveValue('')
    record.checks.push({
      name: `${theme}: cross-provider search, keyboard select, clear, no results, Escape clears search`
    })

    await radio('Low').click()
    await expect.poll(state).toEqual({ model: 'gemini-3.8-flash', effort: 'low' })
    await radio('Low').press('ArrowRight', { delay: 60 })
    await expect.poll(state).toEqual({ model: 'gemini-3.8-flash', effort: 'medium' })
    await radio('Medium').press('End', { delay: 60 })
    await expect(radio('Max')).toBeFocused()
    await radio('Max').press('Space')
    await expect.poll(state).toEqual({ model: 'gemini-3.8-flash', effort: 'max' })
    await radio('Max').press('Home', { delay: 60 })
    await expect(radio('Low')).toBeFocused()
    await radio('Low').press('Space')
    await expect.poll(state).toEqual({ model: 'gemini-3.8-flash', effort: 'low' })
    await radio('Default').click()
    await expect.poll(state).toEqual({ model: 'gemini-3.8-flash', effort: 'default' })
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await trigger().click()
    await expect(radio('Default')).toHaveAttribute('aria-checked', 'true')
    await expect(brand('google')).toHaveAttribute('aria-pressed', 'true')
    record.checks.push({
      name: `${theme}: effort clicks, arrows, Home/End focus, Space, default and reopen preserve selection`
    })

    await brand('google').focus()
    await page.keyboard.press('Home')
    await expect(brand('openai')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(brand('anthropic')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(brand('anthropic')).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('ArrowRight')
    await expect(search()).toBeFocused()
    record.checks.push({ name: `${theme}: provider rail keyboard navigation and search focus` })
  }

  for (const width of [320, 375, 414, 768, 1440]) {
    await render(width === 320 ? 'narrow' : 'reference', 'light', { width, height: 500 })
    await brand('openai').click()
    record.checks.push({
      name: `viewport ${width}`,
      bounds: await checkBounds({ width, height: 500 })
    })
    if (width === 320 || width === 1440) await shot(`picker-${width}`)
  }
  await render('manyModels', 'dark', { width: 663, height: 300 })
  await brand('openai').click()
  await checkBounds({ width: 663, height: 300 })
  const list = panel.locator('[cmdk-list]')
  const scroll = await list.evaluate((element) => {
    const before = element.scrollTop
    element.scrollTop = element.scrollHeight
    return {
      before,
      after: element.scrollTop,
      height: element.clientHeight,
      total: element.scrollHeight
    }
  })
  assert.ok(scroll.after > scroll.before)
  await expect(panel.getByRole('radiogroup')).toBeVisible()
  await shot('picker-short-scroll')
  record.checks.push({
    name: 'long catalog scrolls with a reachable footer in a short viewport',
    scroll
  })

  await render('pending')
  await expect(radio('Low')).toBeDisabled()
  await expect(brand('openai')).toBeDisabled()
  await expect(option('Grok 4.6')).toHaveAttribute('data-disabled', 'true')
  record.checks.push({ name: 'pending writes disable model, provider and thinking changes' })
  await render('noEffort')
  await expect(panel.getByRole('radiogroup')).toHaveCount(0)
  await expect(panel.getByText('This provider has no adjustable reasoning level')).toBeVisible()
  await shot('picker-no-effort')
  record.checks.push({ name: 'unsupported thinking has an explicit explanation' })
  await render()
  await brand('deepseek').click()
  await expect(panel.getByText('No models match your search.')).toBeVisible()
  record.checks.push({ name: 'empty provider remains searchable without inventing choices' })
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
  console.log(JSON.stringify(record, null, 2))
}
