import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-homepage-refresh')
const require = createRequire(path.join(root, 'package.json'))
const { chromium } = require('playwright-core')
const { createServer } = await import(pathToFileURL(require.resolve('vite')).href)
const record = {
  screenshots: [],
  responses: [],
  errors: [],
  consoleErrors: [],
  assertions: [],
  passed: false
}
const server = await createServer({
  configFile: path.join(root, 'config/vite.fixtures.config.ts'),
  server: { host: '127.0.0.1', port: 0, hmr: false },
  logLevel: 'error'
})
let browser

try {
  await mkdir(evidence, { recursive: true })
  await server.listen()
  const address = server.httpServer.address()
  const origin = `http://127.0.0.1:${address.port}`
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  page.setDefaultTimeout(20_000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') {
      record.consoleErrors.push({ message: message.text(), location: message.location() })
    }
  })
  page.on('response', (response) => {
    if (response.status() >= 400) {
      record.responses.push({ status: response.status(), url: response.url() })
    }
  })
  await page.goto(`${origin}/fixtures.html?worker=1`)
  await page.waitForFunction(() => Boolean(window.__orcaComponentFixtureHost))
  const render = async (name, theme = 'dark') => {
    await page.evaluate(
      ([name, theme]) =>
        window.__orcaComponentFixtureHost.render(`onboarding/landing/Landing:${name}`, theme),
      [name, theme]
    )
    await page.waitForFunction(() => document.documentElement.dataset.fixtureState === 'ready')
    await page.getByRole('heading', { name: 'Dravion', exact: true }).waitFor()
  }

  for (const name of ['projects', 'narrow', 'empty', 'gitMissing', 'english']) {
    for (const theme of ['dark', 'light']) {
      await render(name, theme)
      const overflow = await page.locator('#component-fixture-frame').evaluate((frame) => {
        const canvas = frame.querySelector('.overflow-y-auto')
        return canvas.scrollWidth > canvas.clientWidth
      })
      assert.equal(overflow, false, `${name}/${theme} horizontal overflow`)
      const imagesLoaded = await page
        .locator('#component-fixture-frame img')
        .evaluateAll((images) => images.every((image) => image.complete && image.naturalWidth > 0))
      assert.equal(imagesLoaded, true)
      await page.mouse.move(1250, 880)
      const filename = `fixture-${name}-${theme}.png`
      await page
        .locator('#component-fixture-frame')
        .screenshot({ path: path.join(evidence, filename), animations: 'disabled' })
      record.screenshots.push({
        name,
        theme,
        filename,
        horizontalOverflow: false,
        imagesLoaded: true
      })
    }
  }

  await render('projects')
  await page.getByText('GitHub CLI 未安装', { exact: true }).waitFor()
  await page.getByRole('button', { name: '关闭', exact: true }).click()
  assert.equal(await page.getByText('GitHub CLI 未安装', { exact: true }).count(), 0)
  const dismissal = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('orca.preflightBanner.dismissed.gh'))
  )
  assert.ok(dismissal.githubKeys.length > 0)
  record.assertions.push('Optional GitHub setup dismisses and persists its project identity.')

  await render('gitMissing')
  await page.getByText('未安装 Git', { exact: true }).waitFor()
  await page.getByRole('button', { name: '关闭', exact: true }).click()
  assert.equal(await page.getByText('未安装 Git', { exact: true }).count(), 1)
  assert.equal(await page.getByRole('button', { name: '关闭', exact: true }).count(), 0)
  record.assertions.push(
    'Required Git setup remains visible after the optional GitHub notice is dismissed.'
  )

  await render('empty')
  assert.equal(await page.getByText('GitHub CLI 未安装', { exact: true }).count(), 0)
  record.assertions.push('No GitHub setup notice for an empty project catalog.')
  assert.equal(await page.getByRole('button', { name: /Star on GitHub|打开 GitHub/ }).count(), 0)
  record.assertions.push('No upstream GitHub promotion appears on the homepage.')

  // The standalone fixture HTML has no favicon; retain the exact 404 as harness evidence.
  assert.ok(record.responses.every((response) => new URL(response.url).pathname === '/favicon.ico'))
  assert.deepEqual(record.errors, [])
  assert.ok(
    record.consoleErrors.every((error) => new URL(error.location.url).pathname === '/favicon.ico')
  )
  record.assertions.push(
    'All application resources loaded; only the fixture shell favicon may return 404.'
  )
  record.passed = true
} catch (error) {
  record.failure = String(error)
  process.exitCode = 1
} finally {
  if (browser) {
    await browser.close()
  }
  await server.close()
  record.browserClosed = !browser || !browser.isConnected()
  record.serverClosed = !server.httpServer?.listening
  await writeFile(
    path.join(evidence, 'fixture-result.json'),
    `${JSON.stringify(record, null, 2)}\n`
  )
  console.log(JSON.stringify(record, null, 2))
}
