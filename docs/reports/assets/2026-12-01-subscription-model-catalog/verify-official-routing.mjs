import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { chromium, expect } from '@stablyai/playwright-test'
import { createServer } from 'vite'

const evidence = import.meta.dirname
const record = { timestamp: new Date().toISOString(), passed: false, evidenceKind: 'Offline synthetic official catalog and failing supplier API; production components, no paid inference.', checks: [], errors: [] }
let vite, browser
try {
  vite = await createServer({ configFile: 'config/vite.fixtures.config.ts', clearScreen: false, logLevel: 'warn', server: { port: 0, host: '127.0.0.1', open: false, hmr: false } })
  await vite.listen()
  const origin = `http://127.0.0.1:${vite.httpServer.address().port}`
  browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--disable-background-networking'] })
  const page = await browser.newPage({ viewport: { width: 800, height: 760 }, deviceScaleFactor: 1, locale: 'en-US', reducedMotion: 'reduce', serviceWorkers: 'block' })
  page.setDefaultTimeout(10000)
  page.on('pageerror', error => record.errors.push(error.message))
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  const state = async () => JSON.parse(await page.locator('output[data-fixture-state]').getAttribute('data-fixture-state'))
  const openModels = async () => {
    await page.getByRole('button', { name: /^Model / }).click()
    await expect(page.getByRole('combobox')).toBeVisible()
  }
  const load = async (variant, theme = 'light') => {
    await page.goto(`${origin}/fixtures?id=native-chat/session/options/controls/NativeChatOfficialModelCatalog:${variant}&theme=${theme}`)
    await page.evaluate(() => document.fonts.ready)
    await openModels()
  }
  const noSupplierRequests = async () => assert.deepEqual(await page.evaluate(() => window.__supplierRequests), [])
  const anyId = `ccs-${'a'.repeat(64)}`
  await load('ready')
  await expect(page.getByRole('option').filter({ hasText: 'gpt-official-only' })).toBeVisible()
  assert.equal((await state()).writes, 0)
  await page.screenshot({ path: `${evidence}/official-openai-light.png` })
  await page.getByRole('option').filter({ hasText: 'gpt-official-only' }).click()
  assert.equal((await state()).route.model, 'gpt-official-only')
  assert.equal((await state()).route.providerId, anyId)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /^API providers and subscriptions / }).click()
  await page.getByRole('button', { name: /My subscription/ }).click()
  assert.equal((await state()).route.model, 'gpt-official-only')
  assert.equal((await state()).route.providerId, 'account:official-catalog-fixture')
  await page.getByRole('button', { name: /^API providers and subscriptions / }).click()
  await page.getByRole('button', { name: 'Any', exact: true }).click()
  assert.equal((await state()).route.providerId, anyId)
  assert.equal((await state()).route.model, 'gpt-official-only')
  await noSupplierRequests()
  record.checks.push('Official-only ID selectable through Any; changing to subscription and back preserves model; zero supplier catalog calls.')
  await openModels()
  const before = await state()
  await page.locator('button[data-model-brand=anthropic]').click()
  await expect(page.getByRole('option').filter({ hasText: 'claude-official-only' })).toBeVisible()
  assert.deepEqual(await state(), before)
  await page.getByRole('option').filter({ hasText: 'claude-official-only' }).click()
  assert.equal((await state()).route.providerId, anyId)
  assert.equal((await state()).route.app, 'codex')
  assert.equal((await state()).route.model, 'claude-official-only')
  await noSupplierRequests()
  record.checks.push('Browsing another brand never changes route; choosing Claude preserves the selected Any execution channel and client.')
  await load('ready', 'dark')
  await expect(page.getByRole('option')).toHaveCount(2)
  await page.screenshot({ path: `${evidence}/official-openai-dark.png` })
  await load('claude')
  await expect(page.getByRole('option').filter({ hasText: 'claude-official-only' })).toBeVisible()
  await page.screenshot({ path: `${evidence}/official-claude.png` })
  await noSupplierRequests()
  await load('failed')
  await expect(page.getByRole('alert')).toContainText('Official catalog temporarily unavailable')
  await page.screenshot({ path: `${evidence}/official-failed.png` })
  await page.getByRole('combobox').fill('gpt-manual-id')
  await page.getByRole('option', { name: /Use model ID: gpt-manual-id/ }).click()
  assert.equal((await state()).route.model, 'gpt-manual-id')
  assert.equal((await state()).route.providerId, anyId)
  await load('failed')
  await page.getByRole('button', { name: 'Retry model catalog' }).click()
  await expect(page.getByRole('option')).toHaveCount(2)
  assert.equal((await page.evaluate(() => window.__officialRequests)).at(-1).refresh, true)
  await noSupplierRequests()
  record.checks.push('Official failure is visible; manual ID remains usable; retry forces official refresh without querying the execution provider.')
  await load('slow')
  await expect(page.getByRole('option')).toHaveCount(2)
  await page.locator('button[data-model-brand=anthropic]').click()
  await expect(page.locator('span[role=status]')).toContainText('Loading official model catalog')
  await page.locator('button[data-model-brand=openai]').click()
  await expect(page.getByRole('option')).toHaveCount(2)
  await page.waitForTimeout(1200)
  await expect(page.getByRole('option').filter({ hasText: 'claude-official-only' })).toHaveCount(0)
  record.checks.push('Late previous-brand response cannot overwrite the current catalog.')
  await page.setViewportSize({ width: 320, height: 760 })
  await load('narrow')
  const bounds = await page.locator('[data-slot=model-picker]').boundingBox()
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 320)
  await page.screenshot({ path: `${evidence}/official-narrow.png` })
  await expect(page.locator('.animate-spin')).toHaveCount(0)
  assert.deepEqual(record.errors, [])
  record.checks.push('Light/dark/320px narrow menus remain visible; loading uses no spinning indicator.')
  record.passed = true
} catch (error) {
  record.failure = String(error.stack ?? error)
  throw error
} finally {
  await writeFile(`${evidence}/official-routing-verification.json`, JSON.stringify(record, null, 2) + '\n')
  await browser?.close()
  await vite?.close()
}
