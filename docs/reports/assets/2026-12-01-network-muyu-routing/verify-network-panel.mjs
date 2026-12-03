import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { chromium } from 'playwright-core'

const run = promisify(execFile)
const root = path.resolve(import.meta.dirname, '../../../..')
const assets = import.meta.dirname
const prefix = 'right-sidebar/network/NetworkPanel:'
const ids = [
  'sidebar349',
  'sidebar280',
  'proxy349',
  'proxy280',
  'resolution349',
  'cached280',
  'unknown280',
  'candidates280',
  'draft349',
  'settings'
]
const env = {
  ...process.env,
  PATH: `${path.join(root, '.dravion/orca-toolchain/node_modules/.bin')}${path.delimiter}${process.env.PATH}`,
  TAVRO_BACKGROUND_LAUNCH: '1'
}
const report = { screenshots: [], checks: [], cleanup: {} }
let browser

async function render(page, id, theme) {
  await page.evaluate(
    ([fixtureId, fixtureTheme]) =>
      window.__tavroComponentFixtureHost.render(fixtureId, fixtureTheme),
    [`${prefix}${id}`, theme]
  )
  await page.waitForFunction(() =>
    ['ready', 'error'].includes(document.documentElement.dataset.fixtureState)
  )
  const failure = await page.evaluate(() => document.documentElement.dataset.fixtureError)
  assert.equal(failure, undefined)
}

try {
  let shot
  try {
    shot = await run(
      'pnpm',
      [
        'fixtures:shot',
        ...ids.map((id) => prefix + id),
        '--theme',
        'both',
        '--out',
        assets,
        '--json'
      ],
      { cwd: root, env, timeout: 180_000, maxBuffer: 4_000_000 }
    )
  } catch (error) {
    const initial = JSON.parse(error.stdout.trim().split('\n').at(-1))
    report.initialScreenshotErrors = initial.results.filter(
      (entry) => entry.error || entry.pageErrors?.length
    )
    if (
      report.initialScreenshotErrors.some(
        (entry) =>
          entry.error ||
          entry.pageErrors?.some(
            (message) =>
              message !==
              'Failed to load resource: the server responded with a status of 404 (Not Found)'
          )
      )
    ) {
      throw error
    }
    // Preserve a cold fixture-shell resource error, then verify every capture on the warm page.
    shot = await run(
      'pnpm',
      [
        'fixtures:shot',
        ...ids.map((id) => prefix + id),
        '--theme',
        'both',
        '--out',
        assets,
        '--json'
      ],
      { cwd: root, env, timeout: 180_000, maxBuffer: 4_000_000 }
    )
  }
  const payload = JSON.parse(shot.stdout.trim().split('\n').at(-1))
  assert.equal(payload.results.length, ids.length * 2)
  assert.equal(
    payload.results.some((entry) => entry.error || entry.pageErrors?.length),
    false
  )
  report.screenshots = payload.results.map(({ id, theme, path: file }) => ({
    id,
    theme,
    file: path.basename(file)
  }))
  const { url } = JSON.parse(await readFile(path.join(root, '.cache/fixtures/server.json'), 'utf8'))
  browser = await chromium.launch({ headless: true, channel: 'chrome' })
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    reducedMotion: 'reduce'
  })
  const page = await context.newPage()
  const errors = []
  const failedResources = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400)
      failedResources.push({ url: response.url(), status: response.status() })
  })
  await page.goto(`${url}/fixtures.html?worker=1`)
  await page.waitForFunction(() => !!window.__tavroComponentFixtureHost)

  for (const theme of ['light', 'dark']) {
    for (const width of [349, 280]) {
      await render(page, `sidebar${width}`, theme)
      const dimensions = await page.evaluate(() => {
        const panel = document.querySelector('[data-network-fixture]')
        const header = panel.querySelector('header')
        const triggers = [...panel.querySelectorAll('[data-slot="collapsible-trigger"]')]
        const first = triggers[0]
        const texts = first.querySelector('span.min-w-0').children
        const badge = first.querySelector('[data-slot="badge"]')
        const list = panel.querySelector('ul')
        return {
          width: panel.getBoundingClientRect().width,
          header: header.getBoundingClientRect().height,
          rows: triggers.map((row) => row.getBoundingClientRect().height),
          domain: getComputedStyle(texts[0]).fontSize,
          metadata: getComputedStyle(texts[1]).fontSize,
          metadataWhitespace: getComputedStyle(texts[1]).whiteSpace,
          badge: badge.getBoundingClientRect().height,
          horizontalOverflow: list.scrollWidth > list.clientWidth,
          unknown: panel.querySelector('[data-network-entry="unknown"] [data-slot="badge"]')
            .textContent,
          cache: panel.querySelector('[data-network-entry="cache"] [data-slot="badge"]').textContent
        }
      })
      assert.equal(dimensions.width, width)
      assert.equal(dimensions.header, 36)
      assert.deepEqual(dimensions.rows, Array(8).fill(39))
      assert.equal(dimensions.domain, '12px')
      assert.equal(dimensions.metadata, '11px')
      assert.equal(dimensions.metadataWhitespace, 'nowrap')
      assert.equal(dimensions.badge, 14)
      assert.equal(dimensions.horizontalOverflow, false)
      assert.equal(dimensions.unknown, '未知')
      assert.equal(dimensions.cache, '缓存')
      report.checks.push({ theme, width, dimensions })

      const entry = page.locator('[data-network-entry="proxy"]')
      const disclosure = entry.locator('[data-slot="collapsible-trigger"]')
      await disclosure.focus()
      await page.keyboard.press('Enter')
      await page.waitForFunction(
        () =>
          document
            .querySelector('[data-network-entry="proxy"] [data-slot="collapsible-trigger"]')
            .getAttribute('aria-expanded') === 'true'
      )
      const motion = await entry
        .locator('[data-slot="collapsible-content"]')
        .evaluate((element) => ({
          animation: getComputedStyle(element).animationName,
          overflow: element.scrollWidth > element.clientWidth
        }))
      assert.equal(motion.animation, 'none')
      assert.equal(motion.overflow, false)
      await page.keyboard.press('Tab')
      assert.equal(await page.locator(':focus').getAttribute('aria-pressed'), 'false')
      await page.keyboard.press('Space')
      assert.equal(await page.locator(':focus').getAttribute('aria-pressed'), 'true')
      assert.equal(await disclosure.getAttribute('aria-expanded'), 'true')
      await page.keyboard.press('Tab')
      assert.match(await page.locator(':focus').textContent(), /问问 AI/)
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        document
          .querySelector('[data-network-entry="proxy"]')
          .textContent.includes('已加入草稿，尚未发送')
      )
      await page.screenshot({
        path: path.join(assets, `keyboard-reduced-motion-${width}-${theme}.png`)
      })
      report.checks.push({
        theme,
        width,
        keyboardDisclosure: true,
        independentFlag: true,
        draftOnly: true,
        reducedMotion: motion
      })
    }
  }

  await render(page, 'cached280', 'dark')
  const cache = await page.locator('[data-network-entry="cache"]').textContent()
  assert.match(cache, /命中缓存/)
  assert.doesNotMatch(cache, /should-not-appear|本次请求代理解析/)
  await render(page, 'resolution349', 'dark')
  const resolution = await page.locator('[data-network-entry="session"]').textContent()
  assert.match(resolution, /本次请求代理解析，未确认实际连接/)
  assert.match(resolution, /127\.0\.0\.1:7890/)
  assert.match(resolution, /↑ 未报告 · ↓ 未报告/)
  await render(page, 'candidates280', 'light')
  const candidates = await page.locator('[data-network-entry="candidates"]').textContent()
  assert.match(candidates, /未知/)
  assert.match(candidates, /primary-proxy.with-a-long-name/)
  assert.match(candidates, /DIRECT/)
  await render(page, 'draft349', 'light')
  assert.equal(
    await page.locator('#component-fixture-frame').getAttribute('data-network-draft-verified'),
    'true'
  )
  assert.deepEqual(errors, [])
  report.failedResources = failedResources
  assert.equal(
    failedResources.some((resource) => !new URL(resource.url).pathname.endsWith('/favicon.ico')),
    false
  )
  report.checks.push({
    cacheHasNoRouteClaim: true,
    requestResolutionIsQualified: true,
    missingBytesRemainUnknown: true,
    multipleCandidatesRemainUnknown: true,
    existingDraftPreserved: true,
    pageErrors: errors
  })
  report.status = 'passed'
} catch (error) {
  report.status = 'failed'
  report.error = {
    message: error.message,
    stdout: error.stdout,
    stderr: error.stderr,
    stack: error.stack
  }
  process.exitCode = 1
} finally {
  if (browser) {
    await browser.close()
    report.cleanup.browserClosed = true
  }
  try {
    const stopped = await run('pnpm', ['fixtures:shot', '--stop'], {
      cwd: root,
      env,
      timeout: 15_000
    })
    report.cleanup.fixtureServer = stopped.stdout.trim()
  } catch (error) {
    report.cleanup.error = error.message
    process.exitCode = 1
  }
  await writeFile(
    path.join(assets, 'renderer-verification.json'),
    `${JSON.stringify(report, null, 2)}\n`
  )
  console.log(
    JSON.stringify(
      {
        status: report.status,
        screenshots: report.screenshots.length,
        checks: report.checks.length,
        cleanup: report.cleanup,
        error: report.error?.message
      },
      null,
      2
    )
  )
}
