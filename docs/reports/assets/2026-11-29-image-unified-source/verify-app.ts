import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'
import { _electron, expect } from '@stablyai/playwright-test'
import { PNG } from 'pngjs'
import { createPickerElectronFixture } from '../2026-11-28-model-picker-repair/picker-electron-fixture'
import { assertElectronResolvedIsolatedHome } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import {
  getElectronIsolatedKeychainArgs,
  getOrcaElectronLaunchArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = process.cwd()
const evidence = path.resolve('docs/reports/assets/2026-11-29-image-unified-source')
const build = path.resolve(process.argv[2] ?? 'out')
const prefix = build.endsWith('.app') ? 'packaged-' : ''
const keepAlive = setInterval(() => {}, 1000)
const viewport = { width: 1440, height: 960 }

function signIn(home: string, email: string, plan: string) {
  mkdirSync(home, { recursive: true })
  const payload = Buffer.from(
    JSON.stringify({
      email,
      'https://api.openai.com/auth': { chatgpt_plan_type: plan, chatgpt_account_id: email }
    })
  ).toString('base64url')
  writeFileSync(
    path.join(home, 'auth.json'),
    JSON.stringify({
      auth_mode: 'chatgpt',
      tokens: {
        id_token: `fixture.${payload}.fixture`,
        access_token: 'synthetic-only',
        account_id: email
      }
    })
  )
}

async function main() {
  const temporary = mkdtempSync('/private/tmp/dravion-image-unified-')
  const fixture = createPickerElectronFixture(root, build, temporary)
  const systemHome = path.join(fixture.isolation.isolatedHome, '.codex')
  signIn(systemHome, 'plus@example.test', 'plus')
  mkdirSync(path.join(systemHome, 'generated_images'))
  const freeHome = path.join(fixture.profile, 'codex-accounts', 'managed-free', 'home')
  signIn(freeHome, 'free@example.test', 'free')
  writeFileSync(path.join(freeHome, '.orca-managed-home'), 'managed-free\n')
  const seedPath = path.join(fixture.profile, 'orca-data.json')
  const seed = JSON.parse(readFileSync(seedPath, 'utf8'))
  seed.settings.codexManagedAccounts = [
    {
      id: 'managed-free',
      email: 'free@example.test',
      managedHomePath: freeHome,
      providerAccountId: 'free@example.test',
      managedHomeRuntime: 'host',
      createdAt: 1,
      updatedAt: 1,
      lastAuthenticatedAt: 1
    }
  ]
  seed.settings.theme = 'dark'
  seed.settings.pluginSystemEnabled = false
  writeFileSync(seedPath, JSON.stringify(seed))
  copyFileSync(
    path.join(evidence, 'scripted-image-cli.mjs'),
    path.join(temporary, 'codex-scripted-cli.mjs')
  )
  const png = new PNG({ width: 480, height: 320 })
  for (let y = 0; y < png.height; y++)
    for (let x = 0; x < png.width; x++) {
      const i = (y * png.width + x) * 4
      png.data[i] = 60 + Math.floor(x / 4)
      png.data[i + 1] = 120 + Math.floor(y / 4)
      png.data[i + 2] = 140
      png.data[i + 3] = 255
    }
  const bytes = PNG.sync.write(png)
  writeFileSync(path.join(temporary, 'fixture.png'), bytes)
  const requests: Record<string, unknown>[] = []
  const server = createServer(async (req, res) => {
    const chunks = []
    for await (const part of req) chunks.push(Buffer.from(part))
    const body = JSON.parse(Buffer.concat(chunks).toString())
    const authorized = req.headers.authorization === 'Bearer fixture-kernex-key'
    requests.push({
      route: req.url,
      authorized,
      model: body.model,
      prompt: body.prompt,
      response_format: body.response_format,
      n: body.n
    })
    if (!authorized || body.prompt === 'AUTH_FAILURE') {
      res.writeHead(401).end('fixture-kernex-key')
      return
    }
    if (body.prompt === 'CANCEL') return
    if (body.model === 'unsupported-image-model') {
      res.writeHead(400).end('Fixture model does not support images')
      return
    }
    if (req.url !== '/v1/images/generations' || body.response_format !== 'b64_json') {
      res.writeHead(400).end()
      return
    }
    res.writeHead(200, { 'content-type': 'application/json' }).end(
      JSON.stringify({
        created: 1795888800,
        data: [{ b64_json: bytes.toString('base64'), url: 'https://unused.example.test/image.png' }]
      })
    )
  })
  const record: Record<string, any> = {
    passed: false,
    viewport,
    build,
    checks: [],
    realModelRequests: 0,
    boundary:
      'Hidden real Electron, real IPC and persistence. Synthetic CLI accounts and a local Kernex-compatible HTTP service, not a deployed pool or real image model.'
  }
  let app, page, child
  const errors: string[] = []
  try {
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    const address = server.address()
    assert.ok(address && typeof address !== 'string')
    app = await _electron.launch({
      ...(fixture.packaged ? { executablePath: path.join(build, 'Contents/MacOS/Dravion') } : {}),
      args: [
        ...(fixture.packaged
          ? [...getElectronIsolatedKeychainArgs(), '-ApplePersistenceIgnoreState', 'YES']
          : getOrcaElectronLaunchArgs(path.join(fixture.application, 'out/main/index.js'), false)),
        `--user-data-dir=${fixture.profile}`
      ],
      env: {
        ...fixture.env,
        ORCA_BACKGROUND_LAUNCH: '1',
        ORCA_E2E_HEADLESS: '1',
        NODE_ENV: 'development'
      },
      timeout: 45000
    })
    child = app.process()
    assertElectronResolvedIsolatedHome(
      await app.evaluate(({ app }) => app.getPath('home')),
      fixture.isolation
    )
    await app.evaluate('globalThis.__name = (value) => value')
    page = await app.firstWindow({ timeout: 30000 })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize(viewport)
    const shot = async (name) => {
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({
        path: path.join(evidence, `${prefix}${name}.png`),
        animations: 'disabled'
      })
    }
    const rail = (id) => page.locator(`[data-app-rail-item="${id}"]`)
    const picker = () => page.getByRole('combobox', { name: '生成来源', exact: true })
    const menu = () => page.locator('[data-slot="popover-content"]')
    const modelPicker = () => page.getByRole('button', { name: '选择模型', exact: true })
    const chooseModel = async (model: string) => {
      await modelPicker().click()
      await menu().getByRole('combobox').fill(model)
      await menu().getByRole('option').first().click()
      await expect(modelPicker()).toContainText(model)
    }
    const jobs = () => page.evaluate(() => window.api.dravionTools.imageJobs())
    const submit = async (prompt) => {
      await page.getByLabel('图片描述', { exact: true }).fill(prompt)
      await page.getByRole('button', { name: '生成', exact: true }).click()
    }
    const finish = async (prompt, state) =>
      expect
        .poll(async () => (await jobs()).find((job) => job.prompt === prompt)?.state)
        .toBe(state)
    const preview = async (prompt: string) => {
      const result = page
        .locator('article')
        .filter({ has: page.getByText(prompt, { exact: true }) })
      await expect(result.getByRole('link', { name: '下载', exact: true })).toBeVisible()
      const image = result.getByRole('img')
      await expect(image).toBeVisible()
      await expect
        .poll(() =>
          image.evaluate(
            (element: HTMLImageElement) => element.complete && element.naturalWidth > 0
          )
        )
        .toBe(true)
    }
    await rail('image-studio').click()
    await expect(page.getByRole('button', { name: '账号生成', exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'API 生成', exact: true })).toHaveCount(0)
    await picker().click()
    const plus = menu().getByRole('option', { name: /plus@example.test/ })
    const free = menu().getByRole('option', { name: /free@example.test/ })
    await expect(plus).toBeEnabled()
    await expect(free).toBeEnabled()
    await plus.click()
    await expect(plus).toHaveAttribute('aria-current', 'true')
    await expect(free).not.toHaveAttribute('aria-current', 'true')
    await shot('accounts-dark')
    await page.keyboard.press('Escape')
    await expect(picker()).toContainText('plus@example.test')
    await chooseModel('vendor/account-image-model')
    await submit('PLUS_IMAGE')
    await finish('PLUS_IMAGE', 'completed')
    const first = (await jobs()).find((job) => job.prompt === 'PLUS_IMAGE')
    assert.equal(first.attempts[0].accountName, 'plus@example.test')
    assert.equal(first.model, 'vendor/account-image-model')
    await preview('PLUS_IMAGE')
    await shot('plus-result')
    await picker().click()
    await expect(plus).toBeEnabled()
    await plus.click()
    await free.click()
    await page.keyboard.press('Escape')
    await expect(picker()).toContainText('free@example.test')
    await expect
      .poll(() => {
        const directory = path.join(freeHome, 'generated_images')
        return existsSync(directory) ? realpathSync(directory) : null
      })
      .toBe(realpathSync(path.join(systemHome, 'generated_images')))
    await submit('FREE_IMAGE')
    await finish('FREE_IMAGE', 'completed')
    await preview('FREE_IMAGE')
    assert.equal(
      (await jobs()).find((job) => job.prompt === 'FREE_IMAGE').attempts[0].accountName,
      'free@example.test'
    )
    record.checks.push(
      'A single source dropdown replaces both mode buttons; current Plus and managed Free are selectable with a custom model and native image receipts'
    )
    await picker().click()
    await expect(free).toBeEnabled()
    await free.click()
    await plus.click()
    await free.click()
    await page.keyboard.press('Escape')
    await expect(picker()).toContainText('已选 2 个账号')
    await page.getByRole('checkbox').check()
    await submit('ROTATE')
    await finish('ROTATE', 'completed')
    assert.deepEqual(
      (await jobs())
        .find((job) => job.prompt === 'ROTATE')
        .attempts.map((attempt) => attempt.state),
      ['quota', 'completed']
    )
    await picker().click()
    await free.click()
    await page.keyboard.press('Escape')
    signIn(systemHome, 'replacement@example.test', 'pro')
    await picker().click()
    const replacement = menu().getByRole('option', { name: /replacement@example.test/ })
    await expect(replacement).toBeEnabled()
    await expect(replacement).not.toHaveAttribute('aria-current', 'true')
    await expect(picker()).toContainText('所选来源不可用')
    await expect(page.getByRole('button', { name: '生成', exact: true })).toBeDisabled()
    await replacement.click()
    await page.keyboard.press('Escape')
    writeFileSync(path.join(systemHome, 'disable-image'), 'fixture feature disabled')
    await submit('UNSUPPORTED')
    await finish('UNSUPPORTED', 'failed')
    await expect(page.getByText(/当前 Codex 未启用原生图片生成/).first()).toBeVisible()
    await shot('capability-error')
    const cliCalls = readFileSync(path.join(temporary, 'image-cli-calls.jsonl'), 'utf8')
      .trim()
      .split('\n')
      .map(JSON.parse)
    assert.deepEqual(
      cliCalls.map((call) => call.account),
      ['plus@example.test', 'free@example.test', 'plus@example.test', 'free@example.test']
    )
    assert.ok(cliCalls.every((call) => call.threadModel === 'vendor/account-image-model'))
    assert.ok(cliCalls.every((call) => call.turnModel === 'vendor/account-image-model'))
    record.checks.push(
      'A changed sign-in blocks submission until explicitly selected; missing image capability fails visibly; account thread/start and turn/start receive the selected model'
    )
    record.cliCalls = cliCalls
    await picker().click()
    await menu().getByRole('option', { name: '添加账号…', exact: true }).click()
    await page.getByRole('tab', { name: 'Codex', exact: true }).click()
    await page.locator('[data-account-provider-panel="codex"]').waitFor({ state: 'visible' })
    record.checks.push('Manage accounts opens the real native Codex account settings')
    await rail('image-studio').click()
    await app.evaluate(() => {
      const crypto = process.getBuiltinModule('crypto')
      const key = crypto.randomBytes(32)
      globalThis[Symbol.for('orca.host.secretStore')] = {
        isEncryptionAvailable: () => true,
        describeProtectionGap: () => null,
        describeSealing: () => ({ kind: 'host-key', warning: 'Synthetic acceptance storage' }),
        encryptString: (text) => {
          const iv = crypto.randomBytes(12)
          const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
          const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
          return Buffer.concat([iv, cipher.getAuthTag(), encrypted])
        },
        decryptString: (value) => {
          const cipher = crypto.createDecipheriv('aes-256-gcm', key, value.subarray(0, 12))
          cipher.setAuthTag(value.subarray(12, 28))
          return Buffer.concat([cipher.update(value.subarray(28)), cipher.final()]).toString()
        }
      }
    })
    await picker().click()
    await menu().getByRole('option', { name: '添加 API', exact: true }).click()
    await page.getByLabel('配置名称', { exact: true }).fill('Kernex 号池（验收）')
    await page
      .getByLabel('API 基础地址', { exact: true })
      .fill(`http://127.0.0.1:${address.port}/v1`)
    await page.getByLabel('API 密钥', { exact: true }).fill('fixture-kernex-key')
    await page.getByLabel('生图模型 ID', { exact: true }).fill('pool-image-model')
    await page.getByRole('combobox', { name: '图片接口格式', exact: true }).click()
    await page.getByRole('option', { name: 'OpenAI 兼容（base64）', exact: true }).click()
    await shot('kernex-settings')
    await page.getByRole('button', { name: '保存 API', exact: true }).click()
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    await expect(modelPicker()).toContainText('vendor/account-image-model')
    await picker().click()
    await expect(menu().getByRole('option', { name: /replacement@example.test/ })).toBeVisible()
    await expect(menu().getByRole('option', { name: /Kernex 号池/ })).toBeVisible()
    await expect
      .poll(() =>
        menu()
          .getByRole('option')
          .evaluateAll((rows) => rows.every((row) => row.getBoundingClientRect().height >= 43.99))
      )
      .toBe(true)
    record.rowSizes = await menu()
      .getByRole('option')
      .evaluateAll((rows) =>
        rows.map((row) => ({
          height: row.getBoundingClientRect().height,
          fontSize: getComputedStyle(row).fontSize
        }))
      )
    assert.ok(
      record.rowSizes.every((row) => row.height >= 44 && Number.parseFloat(row.fontSize) >= 14)
    )
    await page.keyboard.press('Escape')
    await modelPicker().click()
    await expect(menu().getByRole('option', { name: /定制 Codex/ })).toBeVisible()
    await expect(menu().getByRole('option', { name: /定制 Fable/ })).toBeAttached()
    await expect
      .poll(() => menu().getByRole('option').evaluateAll((rows) =>
        rows.every((row) => row.getBoundingClientRect().height >= 43.99)
      ))
      .toBe(true)
    record.modelRowSizes = await menu().getByRole('option').evaluateAll((rows) => rows.map((row) => ({
      height: row.getBoundingClientRect().height,
      fontSize: getComputedStyle(row).fontSize
    })))
    assert.ok(record.modelRowSizes.every((row) => Number.parseFloat(row.fontSize) >= 14))
    await shot('models-dark')
    await menu().getByRole('combobox').fill('vendor/pool-image-model')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(modelPicker()).toContainText('vendor/pool-image-model')
    await submit('KERNEX_IMAGE')
    await finish('KERNEX_IMAGE', 'completed')
    const apiJob = (await jobs()).find((job) => job.prompt === 'KERNEX_IMAGE')
    assert.deepEqual(apiJob.accountIds, [])
    assert.equal(apiJob.model, 'vendor/pool-image-model')
    const storedBytes = await page.evaluate(
      async (job) =>
        Array.from(
          (await window.api.dravionTools.imageFile(job.id, job.images[0].id, job.images[0].sha256))
            .bytes
        ),
      apiJob
    )
    assert.deepEqual(Buffer.from(storedBytes), bytes)
    assert.deepEqual(requests[0], {
      route: '/v1/images/generations',
      authorized: true,
      model: 'vendor/pool-image-model',
      prompt: 'KERNEX_IMAGE',
      response_format: 'b64_json',
      n: 1
    })
    await preview('KERNEX_IMAGE')
    await shot('kernex-result')
    await picker().click()
    await expect(menu().getByRole('option', { name: /Kernex 号池/ })).toBeEnabled()
    await expect(menu().getByRole('option', { name: /free@example.test/ })).toBeEnabled()
    await shot('unified-sources-dark')
    await page.keyboard.press('Escape')
    await chooseModel('unsupported-image-model')
    await submit('MODEL_FAILURE')
    await finish('MODEL_FAILURE', 'failed')
    assert.equal(requests.filter((req) => req.prompt === 'MODEL_FAILURE').length, 1)
    await shot('model-error')
    await modelPicker().click()
    await menu().getByRole('button', { name: 'pool-image-model', exact: true }).click()
    await expect(modelPicker()).toContainText('pool-image-model')
    await submit('AUTH_FAILURE')
    await finish('AUTH_FAILURE', 'failed')
    await expect(page.getByText(/生图 API 授权失败/).first()).toBeVisible()
    assert.ok(!(await page.locator('body').innerText()).includes('fixture-kernex-key'))
    await submit('CANCEL')
    await finish('CANCEL', 'running')
    await expect.poll(() => requests.some((req) => req.prompt === 'CANCEL')).toBe(true)
    await chooseModel('next-batch-only')
    await picker().click()
    await expect(free).toBeEnabled()
    await free.click()
    await page.keyboard.press('Escape')
    const active = (await jobs()).find((job) => job.prompt === 'CANCEL')
    assert.equal(active.model, 'pool-image-model')
    assert.deepEqual(active.accountIds, [])
    assert.ok(active.apiProfile)
    await page.getByRole('button', { name: /停止/ }).last().click()
    await finish('CANCEL', 'unconfirmed')
    assert.equal(requests.filter((req) => req.prompt === 'CANCEL').length, 1)
    await page.reload()
    await rail('image-studio').click()
    assert.equal(
      (await jobs()).find((job) => job.prompt === 'KERNEX_IMAGE').model,
      'vendor/pool-image-model'
    )
    await picker().click()
    await menu()
      .getByRole('option', { name: /Kernex 号池/ })
      .click()
    await picker().click()
    await menu().getByRole('option', { name: '编辑 API', exact: true }).click()
    await expect(page.getByLabel('API 密钥', { exact: true })).toHaveValue('')
    await expect(page.getByLabel('生图模型 ID', { exact: true })).toHaveValue('pool-image-model')
    await page.keyboard.press('Escape')
    await submit('KERNEX_RELOAD')
    await finish('KERNEX_RELOAD', 'completed')
    await preview('KERNEX_RELOAD')
    assert.equal(requests.length, 5)
    assert.equal(requests.at(-1).model, 'pool-image-model')
    record.requests = requests
    record.checks.push(
      'One grouped dropdown and add/manage actions; chat model list, custom model keyboard selection, exact API model override, source default, saved-profile preservation and batch model persistence; unsupported-model failure, 401 redaction and cancellation without retry'
    )
    await picker().click()
    await expect(free).toBeEnabled()
    await page.evaluate(() => {
      document.documentElement.classList.remove('dark')
      document.documentElement.classList.add('light')
    })
    await shot('unified-sources-light')
    await page.keyboard.press('Escape')
    await page.setViewportSize({ width: 840, height: 760 })
    await picker().click()
    await expect(free).toBeEnabled()
    await shot('narrow-api')
    const bounds = await menu().boundingBox()
    assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= 840)
    await page.keyboard.press('Escape')
    const profile = (await page.evaluate(() => window.api.dravionTools.imageApiProfiles()))[0]
    await page.evaluate(async (saved) => {
      await window.api.dravionTools.imageApiSave({ ...saved, name: 'Kernex updated' })
    }, profile)
    await picker().click()
    await expect(menu().getByRole('option', { name: /Kernex updated/ })).toBeEnabled()
    await page.keyboard.press('Escape')
    await page.getByLabel('图片描述', { exact: true }).fill('STALE_SOURCE')
    await expect(page.getByRole('button', { name: '生成', exact: true })).toBeDisabled()
    await expect(page.getByText(/配置已变更/)).toBeVisible()
    await picker().click()
    await menu()
      .getByRole('option', { name: /Kernex updated/ })
      .click()
    await expect(page.getByRole('button', { name: '生成', exact: true })).toBeEnabled()
    await picker().click()
    await menu().getByRole('option', { name: '编辑 API', exact: true }).click()
    await page.getByRole('button', { name: '移除 API', exact: true }).click()
    await page.getByRole('button', { name: '确认移除', exact: true }).click()
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    await expect(picker()).toContainText('选择账号或 API')
    assert.equal((await jobs()).find((job) => job.prompt === 'KERNEX_IMAGE').images.length, 1)
    record.checks.push(
      'Switching source/model during an active request preserves its batch; stale API revisions require reselection; removing a configuration keeps saved images'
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
    if (app) await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: fixture.profile })
    record.processExited = !child || child.exitCode !== null || child.signalCode !== null
    server.closeAllConnections()
    await new Promise<void>((resolve) => server.close(() => resolve()))
    const pathLog = path.join(temporary, 'image-paths.jsonl')
    if (existsSync(pathLog)) {
      record.imagePaths = readFileSync(pathLog, 'utf8')
        .trim()
        .split('\n')
        .map((line) => {
          const observed = JSON.parse(line)
          try {
            return { ...observed, finalRealDirectory: realpathSync(observed.directory) }
          } catch (error) {
            return { ...observed, finalDirectoryError: String(error) }
          }
        })
    }
    rmSync(temporary, { recursive: true, force: true })
    record.profileRemoved = !existsSync(temporary)
    record.pageErrors = errors
    writeFileSync(
      path.join(evidence, `${prefix}app-result.json`),
      JSON.stringify(record, null, 2) + '\n'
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
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
