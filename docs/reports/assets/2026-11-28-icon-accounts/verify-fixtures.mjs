import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-icon-accounts')
const require = createRequire(path.join(root, 'package.json'))
const { chromium } = require('playwright-core')
const { createServer } = await import(pathToFileURL(require.resolve('vite')).href)
const record = {
  screenshots: [],
  assertions: [],
  errors: [],
  consoleErrors: [],
  responses: [],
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
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 1100, height: 1000 } })
  page.setDefaultTimeout(20_000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') record.consoleErrors.push(message.text())
  })
  page.on('response', (response) => {
    if (response.status() >= 400)
      record.responses.push({ status: response.status(), url: response.url() })
  })
  await page.goto(`${origin}/fixtures.html?worker=1`)
  async function render(id, theme = 'dark', targetPage = page) {
    await targetPage.waitForFunction(() => Boolean(window.__orcaComponentFixtureHost))
    await targetPage.evaluate(
      ([id, theme]) => window.__orcaComponentFixtureHost.render(id, theme),
      [id, theme]
    )
    await targetPage.waitForFunction(
      () => document.documentElement.dataset.fixtureState === 'ready'
    )
    await targetPage.evaluate(() => document.fonts.ready)
  }
  async function shot(name) {
    await page.mouse.move(1050, 980)
    await page
      .locator('#component-fixture-frame')
      .screenshot({ path: path.join(evidence, `${name}.png`), animations: 'disabled' })
    record.screenshots.push(`${name}.png`)
  }
  const providerFixture = 'settings/accounts/AccountProviderSwitcher:'
  for (const theme of ['dark', 'light']) {
    await render(`${providerFixture}common`, theme)
    assert.equal(await page.getByRole('tabpanel').count(), 1)
    await shot(`accounts-${theme}`)
    await page.getByRole('button', { name: '其他提供商（8）', exact: true }).click()
    await shot(`accounts-stored-${theme}`)
    await render(`${providerFixture}narrow`, theme)
    await page.getByRole('button', { name: '其他提供商（8）', exact: true }).click()
    assert.equal(
      await page
        .locator('#component-fixture-frame')
        .evaluate((frame) => frame.scrollWidth > frame.clientWidth),
      false
    )
    await shot(`accounts-narrow-${theme}`)
  }
  await render(`${providerFixture}common`)
  await page.getByLabel('Claude draft', { exact: true }).fill('Unfinished account note')
  await page.getByRole('tab', { name: 'Codex', exact: true }).click()
  await page.getByRole('tab', { name: 'Claude', exact: true }).click()
  assert.equal(
    await page.getByLabel('Claude draft', { exact: true }).inputValue(),
    'Unfinished account note'
  )
  record.assertions.push('Switching providers retains unsaved input and displays only one panel')
  await page.getByRole('tab', { name: 'Claude', exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(
    () => document.querySelector('[role="tab"][data-state="active"]')?.textContent === 'Codex'
  )
  assert.equal(
    await page.getByRole('tab', { name: 'Codex', exact: true }).getAttribute('aria-selected'),
    'true'
  )
  record.assertions.push('Provider tabs support arrow-key navigation')
  await page.getByRole('button', { name: '收纳此提供商', exact: true }).click()
  assert.equal(await page.getByRole('tab', { name: 'Codex', exact: true }).count(), 0)
  assert.deepEqual(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('dravion.accounts.providers.v1:fixture')).includes('codex')
    ),
    true
  )
  await page.getByRole('button', { name: '其他提供商（9）', exact: true }).click()
  await page.getByRole('button', { name: '将 Codex 加入常用', exact: true }).click()
  assert.equal(
    await page.getByRole('tab', { name: 'Codex', exact: true }).getAttribute('aria-selected'),
    'true'
  )
  record.assertions.push('Store and restore update persisted visibility without deleting accounts')
  await page.getByLabel('Search providers').fill('cursor')
  assert.equal(
    await page.getByRole('tab', { name: 'Cursor', exact: true }).getAttribute('aria-selected'),
    'true'
  )
  assert.equal(await page.getByRole('tabpanel').count(), 1)
  await page.getByLabel('Search providers').fill('')
  await page.evaluate(() =>
    document
      .getElementById('accounts-cursor')
      .dispatchEvent(new Event('orca-settings-target-reveal', { bubbles: true }))
  )
  await page.getByLabel('Cursor draft', { exact: true }).waitFor()
  assert.equal(
    await page.getByRole('tab', { name: 'Cursor', exact: true }).getAttribute('aria-selected'),
    'true'
  )
  assert.equal(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('dravion.accounts.providers.v1:fixture')).includes('cursor')
    ),
    true
  )
  record.assertions.push(
    'Search and deep-link reveal stored providers without changing visibility preferences'
  )
  await render(`${providerFixture}allStored`)
  assert.equal(await page.getByRole('tabpanel').count(), 0)
  await page.getByRole('button', { name: '其他提供商（10）', exact: true }).click()
  await page.getByRole('button', { name: '将 Claude 加入常用', exact: true }).click()
  assert.equal(await page.getByRole('tabpanel').count(), 1)
  record.assertions.push('All providers can be stored and recovered')
  await render(`${providerFixture}english`, 'light')
  await page.getByRole('button', { name: 'Other providers (8)', exact: true }).waitFor()
  await shot('accounts-english')

  record.surfaces = []
  for (const [id, name] of [
    ['app-rail/AppRail:tall', 'navigation'],
    ['app-rail/AppRail:shortFolded', 'navigation-short'],
    ['sidebar/chrome/SidebarToolbar:movedHintNarrow', 'sidebar-toolbar'],
    [
      'sidebar/workspace-card/surface/WorktreeCardTrailingIcons:narrowSidebar',
      'sidebar-workspaces'
    ],
    ['native-chat/messages/rows/NativeChatActionsGap:code', 'chat-actions'],
    ['tab-bar/TabBar:mixedTypes', 'tabs-mixed'],
    ['tab-bar/TabBar:constrainedFiles', 'tabs-narrow'],
    ['browser-pane/assemble-chrome/toolbar/browser-chrome-toolbar:idle', 'browser-toolbar']
  ]) {
    await render(id)
    await page.evaluate(() => window.scrollTo(0, 0))
    await shot(name)
    const controls = await page
      .locator('#component-fixture-frame .icon-control')
      .evaluateAll((buttons) =>
        buttons.flatMap((button) => {
          const r = button.getBoundingClientRect()
          if (!r.width || !r.height || r.bottom > innerHeight || r.top < 0) return []
          const clips = []
          for (let parent = button.parentElement; parent; parent = parent.parentElement) {
            const style = getComputedStyle(parent),
              p = parent.getBoundingClientRect()
            if (
              /(hidden|clip|auto|scroll)/.test(style.overflowY) &&
              (r.top < p.top - 1 || r.bottom > p.bottom + 1)
            )
              clips.push(parent.className)
            if (
              /(hidden|clip|auto|scroll)/.test(style.overflowX) &&
              (r.left < p.left - 1 || r.right > p.right + 1)
            )
              clips.push(parent.className)
          }
          return [
            {
              label: button.getAttribute('aria-label') ?? button.textContent,
              width: r.width,
              height: r.height,
              clips
            }
          ]
        })
      )
    record.surfaces.push({ name, controls })
    assert.ok(
      controls.every((control) => control.width >= 32 && control.height >= 32),
      `${name} contains a small icon target`
    )
    assert.ok(
      controls.every((control) => control.clips.length === 0),
      `${name} contains a clipped icon target`
    )
  }

  for (const theme of ['dark', 'light']) {
    await render('ui/button:iconTargets', theme)
    const dimensions = await page
      .locator('#component-fixture-frame button')
      .evaluateAll((buttons) =>
        buttons.map((button) => {
          const bounds = button.getBoundingClientRect()
          const icon = button.querySelector('svg').getBoundingClientRect()
          const edge = document.elementFromPoint(bounds.x + 2, bounds.y + bounds.height / 2)
          return {
            label: button.getAttribute('aria-label'),
            width: bounds.width,
            height: bounds.height,
            icon: icon.width,
            edgeHit: edge === button || button.contains(edge)
          }
        })
      )
    record[`iconDimensions-${theme}`] = dimensions
    assert.ok(
      dimensions.every(
        (button) => button.width >= 32 && button.height >= 32 && button.icon >= 16 && button.edgeHit
      )
    )
    await shot(`icon-targets-${theme}`)
  }
  const coarse = await browser.newPage({ viewport: { width: 1100, height: 1000 }, hasTouch: true })
  await coarse.goto(`${origin}/fixtures.html?worker=1`)
  await render('ui/button:iconTargets', 'dark', coarse)
  const touch = await coarse.locator('#component-fixture-frame button').evaluateAll((buttons) =>
    buttons.map((button) => {
      const r = button.getBoundingClientRect()
      return { width: r.width, height: r.height }
    })
  )
  assert.ok(touch.every((r) => r.width >= 44 && r.height >= 44))
  record.assertions.push(
    'Icon hit targets are at least 32px, glyphs at least 16px, and coarse-pointer targets at least 44px'
  )
  await coarse.close()
  assert.deepEqual(record.errors, [])
  const assetErrors = record.responses.filter((response) => !response.url.endsWith('/favicon.ico'))
  assert.deepEqual(assetErrors, [])
  record.passed = true
} catch (error) {
  record.failure = String(error)
  throw error
} finally {
  await writeFile(path.join(evidence, 'fixture-result.json'), JSON.stringify(record, null, 2))
  await browser?.close()
  await server.close()
}
