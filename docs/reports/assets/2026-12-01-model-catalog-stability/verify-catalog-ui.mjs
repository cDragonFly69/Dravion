import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { chromium, expect } from '@stablyai/playwright-test'
import { createServer } from 'vite'

const evidence = import.meta.dirname
const record = { passed: false, evidenceKind: 'Offline catalog fixtures; real production components and cache store; no paid inference.', bounds: {}, checks: [], errors: [] }
let vite, browser, page
try {
  vite = await createServer({ configFile: 'config/vite.fixtures.config.ts', clearScreen: false, logLevel: 'warn', server: { port: 0, host: '127.0.0.1', open: false, hmr: false } })
  await vite.listen()
  const origin = `http://127.0.0.1:${vite.httpServer.address().port}`
  browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--disable-background-networking'] })
  page = await browser.newPage({ viewport: { width: 800, height: 760 }, deviceScaleFactor: 1, locale: 'en-US', reducedMotion: 'reduce', serviceWorkers: 'block' })
  page.setDefaultTimeout(10000)
  page.on('pageerror', error => record.errors.push(error.message))
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  const open = async () => {
    await page.getByRole('button', { name: /^Model / }).click()
    await expect(page.getByRole('combobox')).toBeVisible()
  }
  const close = async () => {
    await page.getByRole('combobox').clear()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('combobox')).toBeHidden()
  }
  const load = async (variant, theme = 'light') => {
    await page.goto(`${origin}/fixtures?id=native-chat/session/options/controls/NativeChatOfficialModelCatalog:${variant}&theme=${theme}`)
    await page.evaluate(() => document.fonts.ready)
    await open()
  }
  const menu = page.locator('[data-slot=popover-content]').filter({ has: page.locator('[data-slot=model-picker]') })
  const bounds = async (label, screenshot = true) => {
    const box = await menu.boundingBox()
    assert.ok(box)
    assert.equal(box.width, 416, label)
    assert.equal(box.height, 392, label)
    record.bounds[label] = box
    if (screenshot) await page.screenshot({ path: `${evidence}/${label}.png` })
    await expect(menu.locator('.animate-spin')).toHaveCount(0)
  }
  const requests = () => page.evaluate(() => window.__officialRequests)
  const state = async () => JSON.parse(await page.locator('output[data-fixture-state]').getAttribute('data-fixture-state'))

  await load('many')
  await expect(page.getByRole('option')).toHaveCount(22)
  await bounds('gpt-long-light')
  assert.ok(await menu.locator('[cmdk-list]').evaluate(element => element.scrollHeight > element.clientHeight))
  await page.locator('button[data-model-brand=anthropic]').click()
  await expect(page.getByRole('option')).toHaveCount(1)
  await bounds('claude-short-light')
  const loadedRequests = await requests()
  for (let i = 0; i < 3; i++) {
    await page.locator('button[data-model-brand=openai]').click()
    await expect(page.getByRole('option')).toHaveCount(22)
    await page.locator('button[data-model-brand=anthropic]').click()
    await expect(page.getByRole('option')).toHaveCount(1)
  }
  assert.deepEqual(await requests(), loadedRequests)
  await close()
  await open()
  await expect(page.getByRole('option')).toHaveCount(22)
  assert.deepEqual(await requests(), loadedRequests)
  record.checks.push('GPT 22 rows and Claude 1 row keep 416×392; repeated brand switching and reopen cause zero additional IPC or network requests.')
  await page.locator('button[data-model-brand=xai]').click()
  await expect(page.getByRole('option').filter({ hasText: 'grok-official-only' })).toBeVisible()
  await bounds('xai-light')
  await page.getByRole('combobox').fill('unlisted-model')
  await expect(page.getByRole('option', { name: /Use model ID: unlisted-model/ })).toBeVisible()
  await bounds('search-light')
  await page.getByRole('combobox').clear()
  await page.locator('button[data-model-brand=mistral]').click()
  await expect(page.getByRole('alert')).toContainText('is not connected yet')
  await expect(page.getByRole('button', { name: 'Retry model catalog' })).toHaveCount(0)
  await bounds('unavailable-light')

  await load('failed')
  await expect(page.getByRole('alert')).toContainText('could not be reached')
  await bounds('network-failed-light')
  const before = await requests()
  await close()
  await open()
  assert.deepEqual(await requests(), before)
  await page.getByRole('button', { name: 'Retry model catalog' }).click()
  await expect(page.getByRole('option')).toHaveCount(2)
  assert.equal((await requests()).at(-1).refresh, true)
  await bounds('retried-light', false)

  await load('cached')
  await expect(page.getByRole('option')).toHaveCount(2)
  assert.deepEqual(await requests(), [{ app: 'codex', brand: 'openai', cachedOnly: true }])
  record.checks.push('A fresh persisted catalog displays after local hydrate without a network request; a failed empty catalog respects backoff and explicit retry.')
  await load('background')
  await expect(page.getByRole('option')).toHaveCount(2)
  await bounds('background-pending')
  await expect(page.getByText('Loading official model catalog…', { exact: true })).toHaveCount(0)
  await page.getByRole('option').filter({ hasText: 'gpt-official-only' }).click()
  assert.equal((await state()).route.model, 'gpt-official-only')
  await page.evaluate(() => window.__finishCatalogCheck(true))
  await expect(page.getByText('Showing the saved model catalog. The update check failed.')).toBeVisible()
  await expect(page.getByRole('option')).toHaveCount(2)
  await bounds('background-failed')
  await load('background', 'dark')
  await expect(page.getByRole('option')).toHaveCount(2)
  await page.evaluate(() => window.__finishCatalogCheck(false))
  await expect(page.getByRole('option')).toHaveCount(3)
  await bounds('background-updated-dark')
  record.checks.push('Saved models stay selectable during background requests and after failure; a new model updates in place without resizing or a spinner.')

  await load('locked')
  await expect(page.getByRole('option')).toHaveCount(2)
  await expect(page.getByText('Finish or stop the current work and queued messages before changing the API provider.', { exact: true })).toHaveCount(1)
  await bounds('locked-light')
  await page.locator('button[data-model-brand=xai]').click()
  await expect(page.getByRole('option')).toHaveCount(1)
  await bounds('locked-xai-light')
  await page.setViewportSize({ width: 320, height: 760 })
  await load('narrow')
  await expect(page.getByRole('option')).toHaveCount(2)
  const narrow = await menu.boundingBox()
  assert.ok(narrow.x >= 0 && narrow.x + narrow.width <= 320)
  assert.equal(narrow.height, 392)
  await page.screenshot({ path: `${evidence}/narrow-light.png` })
  assert.deepEqual(await page.evaluate(() => window.__supplierRequests), [])
  assert.deepEqual(record.errors, [])
  record.checks.push('Busy explanation appears once; unavailable catalogs have no futile retry; narrow viewport caps width; no supplier catalog calls or browser errors.')
  record.passed = true
} catch (error) {
  record.failure = String(error.stack ?? error)
  if (page) await page.screenshot({ path: `${evidence}/ui-failure.png` })
  throw error
} finally {
  await browser?.close()
  await vite?.close()
  record.browserClosed = !browser?.isConnected()
  await writeFile(`${evidence}/ui-verification.json`, JSON.stringify(record, null, 2) + '\n')
}
