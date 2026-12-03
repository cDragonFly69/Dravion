import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const evidence = import.meta.dirname
const require = createRequire(path.join(root, 'package.json'))
const { chromium, expect } = require('@stablyai/playwright-test')
const { createServer } = await import(pathToFileURL(require.resolve('vite')).href)
const record = { passed: false, checks: [], errors: [], externalModelRequests: 0 }
const server = await createServer({
  configFile: path.join(root, 'config/vite.fixtures.config.ts'),
  server: { host: '127.0.0.1', port: 0, hmr: false },
  logLevel: 'error'
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/fixtures.html?worker=1`)
  await page.waitForFunction(() => Boolean(window.__orcaComponentFixtureHost))
  for (const width of [600, 360]) {
    await page.setViewportSize({ width, height: 760 })
    for (const theme of ['light', 'dark']) {
      await page.evaluate(
        ({ name, theme }) =>
          window.__orcaComponentFixtureHost.render(
            `native-chat/session/options/controls/NativeChatModelRoutePicker:${name}`,
            theme
          ),
        { name: width === 360 ? 'narrow' : 'catalog', theme }
      )
      await page.waitForFunction(() => document.documentElement.dataset.fixtureState === 'ready')
      await expect(page.getByRole('dialog')).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      await page.getByRole('button', { name: '不兼容 API', exact: true }).click()
      await expect(page.getByRole('dialog')).toContainText('Responses')
      await expect(page.locator('[role="option"][data-value="claude-sonnet-4-6"]')).toBeEnabled()
      const custom = 'vendor/free-model'
      await page.getByRole('combobox').fill(custom)
      const option = page.getByRole('option', { name: new RegExp(custom) })
      await expect(option).toBeEnabled()
      const dialogBox = await page.getByRole('dialog').boundingBox()
      const optionBox = await option.boundingBox()
      assert.ok(dialogBox && dialogBox.x >= 0 && dialogBox.x + dialogBox.width <= width + 1)
      assert.ok(optionBox && optionBox.height >= 30 && optionBox.x + optionBox.width <= width + 1)
      await page.screenshot({ path: path.join(evidence, `picker-${width}-${theme}.png`) })
      await option.click()
      await expect(page.getByRole('dialog')).toContainText(custom)
      record.checks.push({ width, theme, dialogBox, optionBox, customModelAccepted: true })
      await page.keyboard.press('Escape')
    }
  }
  assert.deepEqual(record.errors, [])
  record.passed = true
} catch (error) {
  record.failure = error.stack ?? String(error)
  throw error
} finally {
  await browser?.close()
  await server.close()
  record.cleanedUp = true
  await writeFile(
    path.join(evidence, 'fixture-result.json'),
    `${JSON.stringify(record, null, 2)}\n`
  )
  console.log(JSON.stringify(record))
}
