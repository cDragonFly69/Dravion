import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-ui-readability-avatar')
const require = createRequire(path.join(root, 'package.json'))
const { chromium } = require('playwright-core')
const { createServer } = await import(pathToFileURL(require.resolve('vite')).href)
const result = { passed: false, checks: [], surfaces: [], screenshots: [], errors: [] }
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
  const page = await browser.newPage({ viewport: { width: 1100, height: 1100 } })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (error) => result.errors.push(error.message))
  await page.route('https://avatars.githubusercontent.com/**', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" rx="32" fill="${route.request().url().includes('/u/2?') ? '#607d8b' : '#347358'}"/><circle cx="32" cy="24" r="10" fill="white"/><path d="M12 56a20 20 0 0140 0" fill="white"/></svg>`
    })
  )
  await page.goto(`${origin}/fixtures.html?worker=1`)
  async function render(id, theme = 'dark', target = page) {
    await target.waitForFunction(() => Boolean(window.__orcaComponentFixtureHost))
    await target.evaluate(
      ([id, theme]) => window.__orcaComponentFixtureHost.render(id, theme),
      [id, theme]
    )
    await target.waitForFunction(() =>
      ['ready', 'error'].includes(document.documentElement.dataset.fixtureState)
    )
    assert.equal(
      await target.evaluate(() => document.documentElement.dataset.fixtureState),
      'ready',
      `Fixture failed: ${id}`
    )
    await target.evaluate(() => document.fonts.ready)
    await target.evaluate(() => window.scrollTo(0, 0))
  }
  async function screenshot(name, target = page) {
    await target.mouse.move(1050, 1050)
    await target
      .locator('#component-fixture-frame')
      .screenshot({ path: path.join(evidence, `${name}.png`), animations: 'disabled' })
    result.screenshots.push(`${name}.png`)
  }
  async function measure(name, target = page) {
    const controls = await target
      .locator('#component-fixture-frame .icon-control')
      .evaluateAll((buttons) =>
        buttons.flatMap((button) => {
          const r = button.getBoundingClientRect()
          if (!r.width || !r.height || r.top < 0 || r.bottom > innerHeight) return []
          const style = getComputedStyle(button)
          if (style.visibility === 'hidden' || style.opacity === '0') return []
          const clips = []
          for (let parent = button.parentElement; parent; parent = parent.parentElement) {
            const p = parent.getBoundingClientRect(),
              css = getComputedStyle(parent)
            if (css.opacity === '0' || css.visibility === 'hidden') return []
            if (
              /(hidden|clip)/.test(css.overflowY) &&
              (r.top < p.top - 1 || r.bottom > p.bottom + 1)
            )
              clips.push('y:' + parent.className)
            if (
              /(hidden|clip)/.test(css.overflowX) &&
              (r.left < p.left - 1 || r.right > p.right + 1)
            )
              clips.push('x:' + parent.className)
          }
          return [
            {
              label: button.getAttribute('aria-label') || button.textContent,
              width: r.width,
              height: r.height,
              clips
            }
          ]
        })
      )
    result.surfaces.push({ name, controls })
    assert.ok(
      controls.every((control) => control.width >= 32 && control.height >= 32),
      `${name}: small icon target`
    )
    assert.ok(
      controls.every((control) => !control.clips.length),
      `${name}: clipped target`
    )
  }
  const surfaces = [
    ['app-rail/AppRail:tall', 'navigation'],
    ['app-rail/AppRail:shortFolded', 'navigation-short'],
    ['sidebar/chrome/SidebarToolbar:movedHintNarrow', 'sidebar-toolbar'],
    ['sidebar/SidebarBotsSplit:overflowWithWorkspaces', 'bots-workspaces'],
    ['sidebar/SidebarBotsSplit:draggedMin', 'bots-short'],
    ['bots/BotSidebarEntry:normal', 'bot-chats'],
    ['sidebar/workspace-card/surface/WorktreeCardTrailingIcons:narrowSidebar', 'workspace-narrow'],
    ['right-sidebar/source-control/panel/source-control-header:uncommittedMinimum', 'git-minimum'],
    [
      'right-sidebar/source-control/panel/source-control-header:longBranchCreatePrMinimum',
      'git-long-branch'
    ],
    ['right-sidebar/source-control/panel/source-control-header:filterOpenMinimum', 'git-search']
  ]
  for (const theme of ['dark', 'light']) {
    for (const [id, name] of surfaces) {
      await render(id, theme)
      await screenshot(`${name}-${theme}`)
      await measure(`${name}-${theme}`)
      for (const heading of await page.locator('[class~="group/sidebar-header"]').all()) {
        await heading.hover()
        await measure(`${name}-${theme}-header-hover`)
      }
    }
    await render('app-rail/AppRailAccountMenu:githubAvatarOpen', theme)
    await page.waitForFunction(
      () =>
        [
          ...document.querySelectorAll('[data-app-rail-item="account"] img, [role="menu"] img')
        ].filter((img) => img.complete && img.naturalWidth > 0).length === 2
    )
    const avatars = await page
      .locator('[data-app-rail-item="account"] img, [role="menu"] img')
      .evaluateAll((images) =>
        images.map((img) => ({
          src: img.getAttribute('src'),
          size: img.getBoundingClientRect().width
        }))
      )
    assert.equal(avatars[0].src, avatars[1].src)
    assert.deepEqual(
      avatars.map((avatar) => avatar.size),
      [32, 40]
    )
    const rows = await page
      .getByRole('menuitem')
      .evaluateAll((items) =>
        items.map((item) => ({
          height: item.getBoundingClientRect().height,
          fontSize: getComputedStyle(item).fontSize
        }))
      )
    assert.ok(rows.every((row) => row.height >= 40 && row.fontSize === '14px'))
    await screenshot(`account-avatar-${theme}`)
    result.checks.push(`${theme}: same avatar in 32px trigger and 40px menu; 40px/14px menu rows`)
    await render('app-rail/AppRailAccountMenu:longNameOpen', theme)
    await screenshot(`account-long-name-${theme}`)
  }
  await render('app-rail/AppRailAccountMenu:githubAvatarChanges')
  await page.locator('[data-app-rail-item="account"] img').waitFor()
  await page.getByRole('button', { name: 'Replace account avatar', exact: true }).click()
  await page.waitForFunction(() =>
    document
      .querySelector('[data-app-rail-item="account"] img')
      ?.getAttribute('src')
      ?.includes('/u/2?')
  )
  await page.getByRole('button', { name: 'Sign out fixture', exact: true }).click()
  assert.equal(await page.locator('[data-app-rail-item="account"] img').count(), 0)
  result.checks.push('Account state changes replace the image; signing out clears it')
  await page.unroute('https://avatars.githubusercontent.com/**')
  await page.route('https://avatars.githubusercontent.com/**', (route) =>
    route.fulfill({ status: 404, body: '' })
  )
  await render('app-rail/AppRailAccountMenu:githubAvatarOpen')
  await page.waitForFunction(
    () =>
      document.querySelectorAll('[data-app-rail-item="account"] img, [role="menu"] img').length ===
      0
  )
  assert.equal((await page.locator('[data-app-rail-item="account"]').innerText()).trim(), 'A')
  result.checks.push('Image failure retains the account initial and an operable menu')
  await screenshot('account-image-unavailable')
  await page.setViewportSize({ width: 800, height: 360 })
  await render('app-rail/AppRailAccountMenu:shortWindowOpen')
  const menu = await page.getByRole('menu').boundingBox()
  assert.ok(menu.y >= 0 && menu.y + menu.height <= 360)
  await page.getByRole('menuitem').last().scrollIntoViewIfNeeded()
  assert.ok(await page.getByRole('menuitem').last().isVisible())
  await page.keyboard.press('Escape')
  await page.locator('[data-app-rail-item="account"]').click({ position: { x: 2, y: 22 } })
  await page.getByRole('menu').waitFor()
  await page.keyboard.press('Escape')
  assert.ok(
    await page
      .locator('[data-app-rail-item="account"]')
      .evaluate((element) => document.activeElement === element)
  )
  result.checks.push('Short-window menu scrolls; trigger edge click works; Escape returns focus')
  const touch = await browser.newPage({
    viewport: { width: 800, height: 1100 },
    hasTouch: true,
    isMobile: true
  })
  await touch.goto(`${origin}/fixtures.html?worker=1`)
  for (const [id, name] of surfaces.filter(([, name]) =>
    ['navigation', 'sidebar-toolbar', 'git-minimum', 'bot-chats'].includes(name)
  )) {
    await render(id, 'light', touch)
    await measure(`touch-${name}`, touch)
    const bounds = await touch
      .locator('#component-fixture-frame .icon-control')
      .evaluateAll((buttons) =>
        buttons
          .map((button) => button.getBoundingClientRect())
          .filter((rect) => rect.width && rect.height)
          .map((rect) => ({ width: rect.width, height: rect.height }))
      )
    assert.ok(
      bounds.every((rect) => rect.width >= 44 && rect.height >= 44),
      `${name}: touch target too small`
    )
    await screenshot(`touch-${name}`, touch)
  }
  await touch.close()
  assert.deepEqual(result.errors, [])
  result.checks.push(
    'No page errors; desktop and coarse-pointer targets checked in the rendered UI'
  )
  result.passed = true
} catch (error) {
  result.failure = String(error)
  throw error
} finally {
  await browser?.close()
  await server.close()
  result.browserClosed = !browser?.isConnected()
  result.serverClosed = !server.httpServer?.listening
  await writeFile(
    path.join(evidence, 'fixture-result.json'),
    JSON.stringify(result, null, 2) + '\n'
  )
  console.log(
    JSON.stringify({
      passed: result.passed,
      screenshots: result.screenshots.length,
      failure: result.failure,
      cleanup: result.browserClosed && result.serverClosed
    })
  )
}
