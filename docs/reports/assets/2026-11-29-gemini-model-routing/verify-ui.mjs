import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'

const errors = []
const evidence = import.meta.dirname
let vite
let browser
try {
  vite = await createServer({
    configFile: 'config/vite.fixtures.config.ts', clearScreen: false, logLevel: 'warn',
    server: { port: 0, host: '127.0.0.1', open: false, hmr: false },
    plugins: [{ name: 'fixture-empty-favicon', configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url !== '/favicon.ico') return next()
        res.statusCode = 204
        res.end()
      })
    } }]
  })
  await vite.listen()
  browser = await chromium.launch({ headless: true, channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  const port = vite.httpServer.address().port
  const fixture = 'native-chat/session/options/controls/NativeChatModelRoutePicker:geminiModels'
  await page.goto(`http://127.0.0.1:${port}/fixtures.html?worker=1`)
  await page.waitForFunction(() => Boolean(window.__orcaComponentFixtureHost))
  const checks = []
  for (const theme of ['dark', 'light']) {
    await page.evaluate(([id, mode]) => window.__orcaComponentFixtureHost.render(id, mode), [fixture, theme])
    await page.getByRole('option', { name: 'gemini-4-neon', exact: true }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Gemini CLI', exact: true }).count(), 0)
    await page.getByRole('button', { name: 'Gemini', exact: true }).click()
    assert.equal(await page.getByRole('option', { name: 'Sonnet', exact: true }).count(), 0)
    assert.equal(await page.getByRole('option').count(), 3)
    assert.equal(await page.locator('[data-model-section="official"]').count(), 0)
    await page.getByRole('option', { name: 'gemini-4-neon', exact: true }).click()
    assert.equal(await page.getByRole('option', { name: 'gemini-4-neon', exact: true }).getAttribute('aria-current'), 'true')
    assert.equal(await page.getByRole('button', { name: 'Claude Code', exact: true }).getAttribute('aria-pressed'), 'true')
    assert.equal(await page.getByRole('button', { name: 'Any', exact: true }).getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('[data-model-brand="google"]').count(), 3)
    await page.locator('#component-fixture-frame').screenshot({ path: `${evidence}/gemini-models-${theme}.png`, animations: 'disabled' })
    checks.push(`${theme}: Gemini model selection retains Claude executor and Any provider`)
  }
  await writeFile(`${evidence}/ui-result.json`, JSON.stringify({ checks, errors, hidden: true, syntheticCatalog: true, viewport: { width: 1280, height: 900 }, fixtureWidth: 680 }, null, 2) + '\n')
  assert.deepEqual(errors, [])
  console.log(JSON.stringify({ checks, errors }))
} finally {
  await browser?.close()
  await vite?.close()
}
