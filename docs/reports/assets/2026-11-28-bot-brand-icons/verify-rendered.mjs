import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import { createFixturePageRunner } from '../../../../config/scripts/component-fixtures/fixture-page-runner.mjs'

const evidence = import.meta.dirname
const round = process.argv[2] ?? 'diagnostic'
assert.match(round, /^[a-z0-9-]+$/)
const screenshots = path.join(evidence, `screenshots-${round}`)
mkdirSync(screenshots, { recursive: true })
const record = {
  passed: false,
  results: [],
  responses: [],
  consoleErrors: [],
  pageErrors: [],
  cleanup: false
}
let server
let browser
try {
  server = await createServer({
    configFile: 'config/vite.fixtures.config.ts',
    server: { host: '127.0.0.1', port: 0, open: false, hmr: false },
    logLevel: 'warn',
    plugins: [
      {
        name: 'fixture-optional-favicon',
        configureServer(vite) {
          // The fixture HTML has no favicon; only its automatic browser request gets an empty answer.
          vite.middlewares.use('/favicon.ico', (_request, response) => {
            response.statusCode = 204
            response.end()
          })
        }
      }
    ]
  })
  record.fixtureFaviconHandled = true
  await server.listen()
  const address = server.httpServer.address()
  assert.ok(address && typeof address === 'object')
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const observedBrowser = {
    newContext: async (options) => {
      const context = await browser.newContext(options)
      context.on('page', (page) => {
        page.on('response', (response) => {
          if (response.status() >= 400) {
            record.responses.push({ url: response.url(), status: response.status() })
          }
        })
        page.on('pageerror', (error) => record.pageErrors.push(error.message))
        page.on('console', (message) => {
          if (message.type() === 'error') {
            record.consoleErrors.push({ text: message.text(), location: message.location() })
          }
        })
      })
      return context
    }
  }
  const runner = createFixturePageRunner(
    `http://127.0.0.1:${address.port}`,
    Promise.resolve(observedBrowser)
  )
  for (const example of [
    'picker',
    'narrow',
    'claude',
    'codex',
    'workbuddy',
    'deepseek',
    'doubao'
  ]) {
    for (const theme of ['dark', 'light']) {
      record.results.push(
        await runner.screenshotFixture(`bots/BotBrandPictures:${example}`, theme, 1, screenshots)
      )
    }
  }
  record.passed =
    record.results.every((result) => !result.error && result.pageErrors.length === 0) &&
    record.responses.length === 0
} finally {
  await browser?.close()
  await server?.close()
  record.cleanup = true
  writeFileSync(
    path.join(evidence, `rendered-${round}.json`),
    `${JSON.stringify(record, null, 2)}\n`,
    { flag: 'wx' }
  )
}
console.log(JSON.stringify(record))
assert.equal(record.passed, true)
