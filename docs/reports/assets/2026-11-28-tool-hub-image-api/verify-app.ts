import assert from 'node:assert/strict'
import { verifyImages, type AcceptanceRecord } from './verify-image-flow'
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { getE2ECompletedOnboardingProfile } from '../../../../tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import {
  assertElectronResolvedIsolatedHome,
  createElectronHomeIsolation
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { getOrcaElectronLaunchArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = process.cwd()
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-tool-hub-image-api')
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')
const { PNG } = require('pngjs')
const appIndex = process.argv.indexOf('--app')
const packagedApp = appIndex !== -1 ? process.argv[appIndex + 1] : undefined
assert.ok(
  appIndex === -1 || (packagedApp && path.isAbsolute(packagedApp) && existsSync(packagedApp))
)
const prefix = packagedApp ? 'packaged-' : ''

async function main() {
  const temporary = mkdtempSync('/private/tmp/dravion-tool-hub-')
  const profileDir = path.join(temporary, 'profile')
  mkdirSync(profileDir)
  const seed = getE2ECompletedOnboardingProfile()
  writeFileSync(
    path.join(profileDir, 'orca-data.json'),
    JSON.stringify({
      ...seed,
      settings: {
        ...seed.settings,
        theme: 'light',
        uiLanguage: 'zh',
        experimentalAppRail: true,
        floatingTerminalEnabled: false,
        telemetry: { ...seed.settings.telemetry, optedIn: false }
      }
    })
  )
  const isolation = createElectronHomeIsolation({
    inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'zh_CN.UTF-8' },
    launchEnv: {},
    extraEnv: {},
    userDataDir: profileDir
  })
  const png = new PNG({ width: 480, height: 320 })
  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      const i = (png.width * y + x) * 4
      const panel = x > 35 && x < 445 && y > 35 && y < 285
      png.data[i] = panel ? 45 + Math.floor(x / 8) : 225
      png.data[i + 1] = panel ? 100 + Math.floor(y / 6) : 231
      png.data[i + 2] = panel ? 100 + Math.floor(x / 10) : 224
      png.data[i + 3] = 255
    }
  }
  const imageBytes = PNG.sync.write(png)
  const requests: {
    route: string
    model: string
    prompt: string
    format?: string
    authorized: boolean
  }[] = []
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = []
    for await (const chunk of req) {
      chunks.push(Buffer.from(chunk))
    }
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
    const route = req.url ?? ''
    const key = route.startsWith('/ccs/') ? 'fixture-ccs-key' : 'fixture-image-key'
    requests.push({
      route,
      model: body.model,
      prompt: body.prompt,
      format: body.response_format,
      authorized: req.headers.authorization === `Bearer ${key}`
    })
    if (body.prompt === 'FAIL') {
      res.writeHead(401).end(key)
      return
    }
    if (body.prompt === 'CANCEL') {
      return
    }
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ data: [{ b64_json: imageBytes.toString('base64') }] }))
  })
  let app, page, handle
  const record: AcceptanceRecord = {
    viewport: { width: 1440, height: 960 },
    checks: [],
    requests,
    realModelRequests: 0,
    secretStorage: 'isolated AES test port; does not prove macOS Keychain availability',
    packagedApp
  }
  const errors: string[] = []
  try {
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    const address = server.address()
    assert.ok(address && typeof address !== 'string')
    const origin = `http://127.0.0.1:${address.port}`
    const ccsDir = path.join(isolation.isolatedHome, '.cc-switch')
    mkdirSync(ccsDir, { recursive: true })
    const ccsDb = new DatabaseSync(path.join(ccsDir, 'cc-switch.db'))
    ccsDb.exec(
      'CREATE TABLE providers(id TEXT, app_type TEXT, name TEXT, is_current INTEGER, sort_index INTEGER, created_at INTEGER, settings_config TEXT, category TEXT)'
    )
    ccsDb.prepare('INSERT INTO providers VALUES(?,?,?,?,?,?,?,?)').run(
      'images',
      'codex',
      'CCS 图像验收',
      1,
      1,
      1,
      JSON.stringify({
        auth: { OPENAI_API_KEY: 'fixture-ccs-key' },
        config: `model = "fixture-chat"\nmodel_provider = "fixture"\n[model_providers.fixture]\nbase_url = "${origin}/ccs/v1"\nwire_api = "responses"`,
        modelCatalog: {
          models: [{ id: 'fixture-chat', displayName: 'Fixture chat', reasoningLevels: [] }]
        }
      }),
      null
    )
    ccsDb.close()
    const ccsBefore = readFileSync(path.join(ccsDir, 'cc-switch.db'))
    app = await _electron.launch({
      ...(packagedApp ? { executablePath: path.join(packagedApp, 'Contents/MacOS/Dravion') } : {}),
      args: packagedApp
        ? ['--password-store=basic', '--use-mock-keychain', '-ApplePersistenceIgnoreState', 'YES']
        : getOrcaElectronLaunchArgs(path.join(root, 'out/main/index.js'), false),
      env: {
        ...isolation.env,
        ORCA_BACKGROUND_LAUNCH: '1',
        ORCA_E2E_HEADLESS: '1',
        NODE_ENV: packagedApp ? 'production' : 'development'
      },
      timeout: 45000
    })
    handle = app.process()
    assertElectronResolvedIsolatedHome(
      await app.evaluate(({ app }) => app.getPath('home')),
      isolation
    )
    await app.evaluate('globalThis.__name = (value) => value')
    await app.evaluate(() => {
      const crypto = process.getBuiltinModule('crypto')
      const key = crypto.randomBytes(32)
      globalThis[Symbol.for('orca.host.secretStore')] = {
        isEncryptionAvailable: () => true,
        describeProtectionGap: () => null,
        describeSealing: () => ({
          kind: 'host-key',
          warning: 'Isolated acceptance test encryption'
        }),
        encryptString: (text) => {
          const iv = crypto.randomBytes(12)
          const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
          const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
          return Buffer.concat([iv, cipher.getAuthTag(), encrypted])
        },
        decryptString: (bytes) => {
          const cipher = crypto.createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12))
          cipher.setAuthTag(bytes.subarray(12, 28))
          return Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString('utf8')
        }
      }
    })
    page = await app.firstWindow({ timeout: 30000 })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize(record.viewport)
    const screenshot = async (name: string) => {
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({
        path: path.join(evidence, `${prefix}${name}.png`),
        animations: 'disabled'
      })
    }
    const rail = (id: string) => page.locator(`[data-app-rail-item="${id}"]`)
    await rail('knowledge').waitFor()
    assert.equal(
      await app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().every((w) => !w.isVisible())
      ),
      true
    )
    for (const id of ['knowledge', 'image-studio', 'accounts']) {
      const size = await rail(id).boundingBox()
      assert.ok(size && size.width >= 44 && size.height >= 44)
    }
    await rail('knowledge').click()
    await page.getByRole('button', { name: '添加笔记', exact: true }).click()
    await page.getByLabel('标题', { exact: true }).fill('工具入口验收笔记')
    await page.getByLabel('正文（Markdown）', { exact: true }).fill('第一版：记录 API 与账号来源。')
    await page.getByRole('button', { name: '保存', exact: true }).click()
    await page.getByRole('heading', { name: '工具入口验收笔记' }).waitFor()
    await page.getByRole('button', { name: '编辑', exact: true }).click()
    await page
      .getByLabel('正文（Markdown）', { exact: true })
      .fill('第二版：来源选择与图片保存已经验证。')
    await page.getByRole('button', { name: '保存', exact: true }).click()
    await expect(
      page.getByText('第二版：来源选择与图片保存已经验证。', { exact: true }).last()
    ).toBeVisible()
    const card = await page.evaluate(async () => {
      const result = await window.api.dravionTools.knowledgeSearch({ query: '工具入口验收笔记' })
      return window.api.dravionTools.knowledgeRead(result.cards[0].id)
    })
    assert.equal(card.revision, 2)
    assert.ok(card.history.length >= 2)
    await page.getByRole('textbox', { name: /搜索最近/ }).fill('工具入口验收')
    await screenshot('knowledge-light')
    record.checks.push(
      'Knowledge navigation, add/edit/search, revision persistence through real IPC'
    )

    await rail('accounts').click()
    await page.getByRole('tab', { name: 'Codex', exact: true }).click()
    await page.locator('[data-account-provider-panel="codex"]').waitFor({ state: 'visible' })
    record.accountButtons = await page
      .locator('[data-account-provider-panel="codex"] button')
      .allTextContents()
    assert.ok(record.accountButtons?.some((label) => /添加|登录|Add|Sign in/.test(label)))
    await screenshot('accounts-light')
    record.checks.push(
      'Account shortcut reaches the existing local multi-account provider pane and add/login controls'
    )

    record.checks.push(
      ...(await verifyImages(
        page,
        origin,
        requests,
        imageBytes,
        path.join(ccsDir, 'cc-switch.db'),
        ccsBefore,
        screenshot
      ))
    )
    assert.equal(
      await app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().every((w) => !w.isVisible())
      ),
      true
    )
    assert.deepEqual(errors, [])
    record.passed = true
  } catch (error) {
    record.failure = String(error)
    if (page) {
      record.dom = await page
        .locator('body')
        .innerText()
        .catch(() => '')
      await page.screenshot({ path: path.join(evidence, `${prefix}failure.png`) }).catch(() => {})
    }
    throw error
  } finally {
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profileDir })
    }
    record.processExited = !handle || handle.exitCode !== null || handle.signalCode !== null
    server.closeAllConnections()
    await new Promise<void>((resolve) => server.close(() => resolve()))
    rmSync(temporary, { recursive: true, force: true })
    record.profileRemoved = !existsSync(temporary)
    record.pageErrors = errors
    writeFileSync(
      path.join(evidence, `${prefix}app-result.json`),
      `${JSON.stringify(record, null, 2)}\n`
    )
    console.log(
      JSON.stringify({
        passed: record.passed,
        failure: record.failure,
        processExited: record.processExited,
        profileRemoved: record.profileRemoved
      })
    )
  }
}
const keepAlive = setInterval(() => {}, 1000)
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
