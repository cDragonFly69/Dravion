import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { chromium, expect } from '@stablyai/playwright-test'
import { createServer } from 'vite'

const evidence = import.meta.dirname
const record = { passed: false, screenshots: [], targets: [], errors: [] }
let vite, browser
try {
  vite = await createServer({ configFile: 'config/vite.fixtures.config.ts', clearScreen: false, logLevel: 'warn', server: { port: 0, host: '127.0.0.1', open: false, hmr: false } })
  await vite.listen()
  const origin = `http://127.0.0.1:${vite.httpServer.address().port}`
  browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--disable-background-networking'] })
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, locale: 'zh-CN', reducedMotion: 'reduce', serviceWorkers: 'block' })
  page.on('pageerror', error => record.errors.push(error.message))
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  for (const theme of ['light', 'dark']) {
    await page.goto(`${origin}/fixtures?id=status-bar/usage/AntigravityUsage:eligibilityMenu&theme=${theme}`)
    await page.getByRole('button', { name: 'Antigravity', exact: true }).click()
    const manage = page.getByRole('menuitem', { name: /管理.*账|Manage Accounts/ })
    await expect(manage).toBeVisible()
    const filename = `eligibility-actions-${theme}.png`
    await page.screenshot({ path: `${evidence}/${filename}` })
    record.screenshots.push(filename)
    await manage.click()
    const target = await page.evaluate(async () => {
      const { useAppStore } = await import('/src/store/index.ts')
      return useAppStore.getState().settingsNavigationTarget
    })
    assert.equal(target.pane, 'accounts')
    assert.equal(target.sectionId, 'accounts-antigravity')
    record.targets.push(target)
    await expect(page.getByRole('menuitem')).toHaveCount(0)
    await page.goto(`${origin}/fixtures?id=native-chat/session/options/controls/NativeChatModelReference:reference&theme=${theme}`)
    await page.locator('button[data-size="model-picker"]:visible').click()
    await page.locator('[data-model-brand="openai"]').click()
    await expect(page.locator('[cmdk-item]').first()).toBeVisible()
    assert.equal(await page.locator('[cmdk-group-heading]').count(), 0)
    const modelFile = `model-menu-${theme}.png`
    await page.screenshot({ path: `${evidence}/${modelFile}` })
    record.screenshots.push(modelFile)
    await page.getByRole('option', { name: /GPT-5.6 Terra/ }).click()
    await expect(page.locator('output')).toHaveAttribute('data-fixture-state', /gpt-5.6-terra/)
  }
  assert.deepEqual(record.errors, [])
  record.passed = true
} catch (error) {
  record.failure = String(error.stack ?? error)
  process.exitCode = 1
} finally {
  await browser?.close()
  await vite?.close()
  record.cleanedUp = true
  await writeFile(`${evidence}/verification.json`, JSON.stringify(record, null, 2) + '\n')
  console.log(JSON.stringify(record))
}
