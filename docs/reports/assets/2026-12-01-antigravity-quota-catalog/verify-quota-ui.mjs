import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { chromium, expect } from '@stablyai/playwright-test'
import { createServer } from 'vite'

const evidence = import.meta.dirname
const record = {
  passed: false,
  evidenceKind: 'Production components with synthetic quota; no real account or inference.',
  viewport: { width: 1040, height: 760 },
  screenshots: [],
  modelMenus: [],
  errors: []
}
let vite, browser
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
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--disable-background-networking']
  })
  const page = await browser.newPage({
    viewport: record.viewport,
    deviceScaleFactor: 1,
    locale: 'zh-CN',
    reducedMotion: 'reduce',
    serviceWorkers: 'block'
  })
  page.setDefaultTimeout(10000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  await page.route('**/*', (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort()
  )
  for (const theme of ['light', 'dark']) {
    for (const variant of ['groups', 'unavailable', 'eligibility']) {
      await page.goto(`${origin}/fixtures?id=status-bar/usage/AntigravityUsage:${variant}&theme=${theme}`)
      await page.evaluate(() => document.fonts.ready)
      await expect(page.getByText('Antigravity', { exact: true }).first()).toBeVisible()
      if (variant === 'groups') {
        for (const name of [
          'Gemini Models · 5h', 'Gemini Models · weekly',
          'Claude and GPT models · 5h', 'Claude and GPT models · weekly'
        ]) {
          await expect(page.getByText(name, { exact: true }).last()).toBeVisible()
        }
        await expect(page.getByText('40%', { exact: true }).last()).toBeVisible()
      } else {
        assert.ok((await page.locator('body').innerText()).includes('Antigravity'))
        assert.equal(await page.locator('[role=progressbar]').count(), 0)
        if (variant === 'eligibility') {
          await expect(page.getByText(/Google 要求此账号完成 Antigravity 资格验证/)).toBeVisible()
        }
      }
      const filename = `quota-${variant}-${theme}.png`
      await page.screenshot({ path: `${evidence}/${filename}` })
      record.screenshots.push(filename)
    }
    await page.goto(`${origin}/fixtures?id=native-chat/session/options/controls/AntigravityModelCatalog:cached&theme=${theme}`)
    const trigger = page.getByRole('button', { name: /^模型 / })
    await trigger.click()
    const menu = page.getByRole('dialog')
    await expect(menu.getByRole('option').first()).toBeVisible()
    const bounds = await menu.boundingBox()
    assert.equal(bounds.width, 416)
    assert.equal(bounds.height, 392)
    for (const brand of ['google', 'anthropic']) {
      await menu.locator(`[data-model-brand="${brand}"]`).click()
      const count = await menu.getByRole('option').count()
      assert.equal(count, brand === 'google' ? 6 : 2)
      const filename = `models-${brand}-${theme}.png`
      await page.screenshot({ path: `${evidence}/${filename}` })
      record.screenshots.push(filename)
      record.modelMenus.push({ theme, brand, count, width: bounds.width, height: bounds.height })
    }
    await menu.locator('[cmdk-item][data-value="claude-opus-5-5"]').click()
    await expect(page.locator('output')).toHaveAttribute('data-fixture-state', /"model":"claude-opus-5-5"/)
    await page.keyboard.press('Escape')
    await trigger.click()
    await expect(menu.locator('[cmdk-item][data-value="claude-opus-5-5"]')).toBeVisible()
    assert.equal(await menu.locator('[role="status"]').count(), 0)
    await page.keyboard.press('Escape')
  }
  assert.deepEqual(record.errors, [])
  record.passed = true
} catch (error) {
  record.failure = String(error)
  process.exitCode = 1
} finally {
  if (browser) await browser.close()
  if (vite) await vite.close()
  record.browserClosed = true
  record.serverClosed = true
  await writeFile(`${evidence}/quota-ui-verification.json`, JSON.stringify(record, null, 2) + '\n')
  console.log(JSON.stringify(record))
}
