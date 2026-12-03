import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { chromium, expect } from '@stablyai/playwright-test'
import { createServer } from 'vite'

const evidence = import.meta.dirname
const record = {
  timestamp: new Date().toISOString(),
  passed: false,
  evidenceKind: 'Production RoutePicker rendered with an offline replay of the four IDs in live-model-catalog.json; network calls are independently recorded there.',
  checks: [],
  errors: []
}
let vite, browser
try {
  vite = await createServer({ configFile: 'config/vite.fixtures.config.ts', clearScreen: false, logLevel: 'warn', server: { port: 0, host: '127.0.0.1', open: false, hmr: false } })
  await vite.listen()
  const origin = `http://127.0.0.1:${vite.httpServer.address().port}`
  browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--disable-background-networking'] })
  const page = await browser.newPage({ viewport: { width: 800, height: 640 }, deviceScaleFactor: 1, locale: 'en-US', reducedMotion: 'reduce', serviceWorkers: 'block' })
  page.setDefaultTimeout(10000)
  page.on('pageerror', error => record.errors.push(error.message))
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  const state = async () => JSON.parse(await page.locator('output[data-fixture-state]').getAttribute('data-fixture-state'))
  const requests = () => page.evaluate(() => window.__modelCatalogRequests)
  const load = async (variant, theme = 'light') => {
    await page.goto(`${origin}/fixtures?id=native-chat/session/options/controls/NativeChatModelRoutePicker:${variant}&theme=${theme}`)
    await page.evaluate(() => document.fonts.ready)
    await expect(page.getByRole('combobox')).toBeVisible()
  }
  await load('emptyNativeCatalog')
  await expect(page.getByText('From Recorded API source', { exact: true })).toBeVisible()
  await expect.poll(async () => (await requests()).length).toBe(1)
  assert.deepEqual(await requests(), [{ app: 'codex', providerId: `ccs-${'a'.repeat(64)}`, refresh: false }])
  assert.equal((await state()).count, 0)
  for (const id of ['codex-auto-review', 'gpt-5.3-codex-spark', 'gpt-6-astra', 'gpt-6.1-sol']) {
    await page.getByRole('combobox').fill(id)
    await expect(page.getByRole('option')).toHaveCount(1)
    await expect(page.getByRole('option')).toContainText(id)
  }
  await page.getByRole('combobox').clear()
  await page.screenshot({ path: `${evidence}/empty-native-api-catalog.png` })
  await page.getByRole('button', { name: 'Client models', exact: true }).click()
  await expect(page.getByRole('option')).toHaveCount(0)
  assert.equal((await state()).count, 0)
  assert.equal((await requests()).length, 1)
  record.checks.push('An empty native catalog automatically loads the current available API source; all four recorded IDs are searchable; opening and returning to client models never save a route.')

  await load('emptyNativeCatalog', 'dark')
  await page.getByRole('combobox').fill('gpt-6-astra')
  await expect(page.getByRole('option')).toHaveCount(1)
  await page.getByRole('option').click()
  await expect.poll(async () => (await state()).count).toBe(1)
  assert.deepEqual(await state(), { model: 'gpt-6-astra', provider: `ccs-${'a'.repeat(64)}`, count: 1, managed: false })
  record.checks.push('Choosing a returned model saves that model and its actual supplier exactly once.')

  await load('nativeCatalog')
  await expect(page.getByRole('option')).toHaveCount(1)
  await expect(page.getByRole('option')).toContainText('Native account model')
  assert.deepEqual(await requests(), [])
  await load('explicitNativeCatalog')
  await expect(page.getByRole('option')).toHaveCount(0)
  assert.deepEqual(await requests(), [])
  record.checks.push('An existing native catalog or an explicit native browse never auto-selects the global CC Switch API source.')

  await load('otherAccountCatalog')
  await expect(page.getByRole('option')).toHaveCount(0)
  await expect(page.locator('p[role=status]')).toContainText('This account has not provided a model catalog.')
  assert.deepEqual(await requests(), [])
  await page.getByRole('button', { name: 'Choose account…', exact: true }).click()
  assert.equal((await state()).managed, true)
  assert.equal((await state()).count, 0)
  await page.screenshot({ path: `${evidence}/other-account-no-borrowed-catalog.png` })
  await load('ownAccountCatalog')
  await expect(page.getByRole('option')).toHaveCount(1)
  await expect(page.getByRole('option')).toContainText('gpt-6-astra')
  await expect(page.getByRole('option')).not.toContainText('Native account model')
  await load('boundAccountCatalog')
  await expect(page.getByRole('option')).toHaveCount(1)
  await expect(page.getByRole('option')).toContainText('Native account model')
  record.checks.push('A different official account never borrows the current account catalog; its own authoritative entries are retained, and the session-bound official account can use its own native catalog.')

  await load('readOnlyCatalog')
  await expect(page.getByText('This chat cannot change its model source.', { exact: true })).toBeVisible()
  await expect.poll(async () => (await requests()).length).toBe(1)
  const options = page.getByRole('option')
  assert.ok(await options.count() > 0)
  for (const option of await options.all()) await expect(option).toHaveAttribute('aria-disabled', 'true')
  assert.equal((await state()).count, 0)
  record.checks.push('A disabled source still lists real models and explains why selection is unavailable.')
  assert.deepEqual(record.errors, [])
  record.passed = true
} catch (error) {
  record.failure = String(error.stack ?? error)
  throw error
} finally {
  await writeFile(`${evidence}/model-routing-verification.json`, JSON.stringify(record, null, 2) + '\n')
  await browser?.close()
  await vite?.close()
}
