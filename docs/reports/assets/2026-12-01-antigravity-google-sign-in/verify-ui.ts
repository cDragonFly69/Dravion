import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { _electron as electron, expect, type Page } from '@stablyai/playwright-test'
import { getE2ECompletedOnboardingProfile } from '../../../../tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import {
  assertElectronResolvedIsolatedHome,
  createElectronHomeIsolation
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { getTavroElectronLaunchArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = process.cwd()
const output = path.join(root, 'docs/reports/assets/2026-12-01-antigravity-google-sign-in')
const viewport = { width: 1280, height: 860 }
const section = (page: Page) => page.locator('#accounts-antigravity')

async function main() {
  assert.equal(process.env.TAVRO_BACKGROUND_LAUNCH, '1')
  const temporary = mkdtempSync(path.join(tmpdir(), 'tavro-google-login-ui-'))
  const userDataDir = path.join(temporary, 'profile')
  const bin = path.join(temporary, 'archive')
  mkdirSync(bin, { recursive: true })
  mkdirSync(userDataDir, { recursive: true })
  const executable = path.join(bin, 'antigravity')
  writeFileSync(
    executable,
    `#!${process.execPath}\n${readFileSync(path.join(output, 'agy-fixture.cjs'), 'utf8')}`
  )
  chmodSync(executable, 0o755)
  const archivePath = path.join(temporary, 'cli.tar.gz')
  execFileSync('tar', ['-czf', archivePath, '-C', bin, 'antigravity'])
  const archive = readFileSync(archivePath)
  const seed = getE2ECompletedOnboardingProfile()
  const settings = {
    uiLanguage: 'zh' as const,
    theme: 'dark' as const,
    experimentalAppRail: true,
    antigravityManagedAgyEnabled: true,
    antigravityChatAuth: { method: 'oauth-personal' },
    pluginSystemEnabled: false
  }
  writeFileSync(
    path.join(userDataDir, 'orca-data.json'),
    JSON.stringify({ ...seed, settings: { ...seed.settings, ...settings } })
  )
  const isolation = createElectronHomeIsolation({
    inheritedEnv: {
      PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin:/usr/sbin:/sbin`,
      TMPDIR: temporary,
      LANG: 'zh_CN.UTF-8'
    },
    launchEnv: {},
    extraEnv: { SSH_CONNECTION: '127.0.0.1 1 127.0.0.1 2' },
    userDataDir
  })
  const result: Record<string, unknown> = {
    viewport,
    simulated: [
      'Google authorization',
      'official manifest and archive responses',
      'mock OS keychain'
    ],
    real: [
      'built Electron renderer and IPC',
      'managed archive SHA-512 and executable version validation',
      'CLI process and cancellation',
      'account persistence and selection'
    ]
  }
  const errors: string[] = []
  let app: Awaited<ReturnType<typeof electron.launch>> | undefined
  let page: Page | undefined
  const screenshot = async (name: string) =>
    page!.screenshot({ path: path.join(output, `${name}.png`), animations: 'disabled' })
  const launch = async (holdManifest: boolean) => {
    app = await electron.launch({
      args: getTavroElectronLaunchArgs(path.join(root, 'out/main/index.js'), false),
      env: {
        ...isolation.env,
        NODE_ENV: 'development',
        TAVRO_BACKGROUND_LAUNCH: '1',
        TAVRO_E2E_HEADLESS: '1'
      },
      timeout: 30_000
    })
    assertElectronResolvedIsolatedHome(
      await app.evaluate(({ app }) => app.getPath('home')),
      isolation
    )
    await app.evaluate(
      ({ net, shell }, payload) => {
        const fixture = {
          hold: payload.holdManifest,
          fail: false,
          release: null as (() => void) | null,
          manifests: 0,
          archives: 0,
          opened: [] as string[]
        }
        Object.assign(globalThis, { antigravityUiFixture: fixture })
        shell.openExternal = async (url: string) => {
          const parsed = new URL(url)
          if (parsed.origin !== 'https://accounts.google.com')
            throw new Error('Unexpected external browser target')
          fixture.opened.push(parsed.origin + parsed.pathname)
        }
        const original = net.fetch.bind(net)
        net.fetch = async (input, init) => {
          const url = String(input)
          if (
            url.startsWith(
              'https://antigravity-cli-auto-updater-974169037036.us-central1.run.app/manifests/'
            )
          ) {
            fixture.manifests += 1
            if (fixture.hold)
              await new Promise<void>((resolve) => {
                fixture.release = resolve
              })
            return fixture.fail
              ? new Response('Synthetic lookup failure', { status: 503 })
              : Response.json({ version: '1.99.0', url: payload.url, sha512: payload.sha512 })
          }
          if (url === payload.url) {
            const bytes = Buffer.from(payload.archive, 'base64')
            const headers = { 'Content-Length': String(bytes.length) }
            if (init?.method === 'HEAD') return new Response(null, { headers })
            fixture.archives += 1
            return new Response(bytes, { headers })
          }
          return original(input, init)
        }
      },
      {
        holdManifest,
        archive: archive.toString('base64'),
        sha512: createHash('sha512').update(archive).digest('hex'),
        url: 'https://storage.googleapis.com/antigravity-public/antigravity-cli/1.99.0-fixture/darwin-arm/cli_mac_arm64.tar.gz'
      }
    )
    page = await app.firstWindow({ timeout: 30_000 })
    page.setDefaultTimeout(15_000)
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error' && message.text().includes('render crash contained'))
        errors.push(message.text())
    })
    await page.setViewportSize(viewport)
    await page.waitForFunction(() => window.__store?.getState().workspaceSessionReady === true)
    assert.equal(
      await app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().every((window) => !window.isVisible())
      ),
      true
    )
    await page.evaluate(() => window.__store!.getState().openSettingsPage())
    await page.getByRole('button', { name: 'AI 提供商账户', exact: true }).click()
    await page.getByRole('button', { name: 'Antigravity', exact: true }).click()
    await expect(section(page)).toBeVisible()
  }
  const close = async () => {
    if (!app) return
    const child = app.process()
    await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: userDataDir })
    assert.ok(child.exitCode !== null || child.signalCode !== null)
    app = undefined
    page = undefined
  }
  try {
    await launch(true)
    const signIn = section(page!).getByRole('button', { name: '使用 Google 登录', exact: true })
    await expect(signIn).toBeEnabled()
    await screenshot('01-ready-without-runtime')
    await signIn.click()
    await expect(section(page!).getByText('正在查找最新版本…', { exact: true })).toBeVisible()
    await expect(
      section(page!).getByText('正在准备 Antigravity，以便使用 Google 登录…', { exact: true })
    ).toBeVisible()
    await screenshot('02-preparing')
    await section(page!).getByRole('button', { name: '取消登录', exact: true }).click()
    await expect(section(page!).getByRole('button', { name: '重试', exact: true })).toBeEnabled()
    await app!.evaluate(() => {
      const fixture = (globalThis as any).antigravityUiFixture
      fixture.fail = true
      fixture.hold = false
      fixture.release()
    })
    await expect(
      section(page!)
        .getByRole('alert')
        .filter({ hasText: /release lookup failed/ })
    ).toBeVisible()
    await screenshot('03-cancelled-download-failure')
    result.cancelDuringPreparation = true
    await app!.evaluate(() => {
      ;(globalThis as any).antigravityUiFixture.fail = false
    })
    await section(page!).getByRole('button', { name: '重试', exact: true }).click()
    const code = () => section(page!).getByRole('textbox')
    await expect(code()).toBeVisible({ timeout: 30_000 })
    await screenshot('04-google-authorization')
    await section(page!).getByRole('button', { name: '打开 Google 登录', exact: true }).click()
    await code().fill('https://antigravity.google/oauth-callback?code=first&state=wrong-state')
    await section(page!).getByRole('button', { name: '继续', exact: true }).click()
    await expect(section(page!).getByRole('alert')).toBeVisible()
    await expect(code()).toBeEnabled()
    result.wrongCallbackStaysEditable = true
    await code().fill('reject')
    await section(page!).getByRole('button', { name: '继续', exact: true }).click()
    await expect(
      section(page!)
        .getByRole('alert')
        .filter({ hasText: /accept that code/ })
    ).toBeVisible()
    await screenshot('05-rejected-code')
    await section(page!).getByRole('button', { name: '重试', exact: true }).click()
    await code().fill('first')
    await section(page!).getByRole('button', { name: '继续', exact: true }).click()
    await expect(section(page!).getByText('first@example.invalid', { exact: true })).toBeVisible()
    await expect(
      section(page!).getByRole('button', { name: '添加账户', exact: true })
    ).toBeEnabled()
    await screenshot('06-signed-in')
    await section(page!).getByRole('button', { name: '添加账户', exact: true }).click()
    await code().fill('second')
    await section(page!).getByRole('button', { name: '继续', exact: true }).click()
    await expect(section(page!).getByText('second@example.invalid', { exact: true })).toBeVisible()
    await expect(section(page!).getByText('first@example.invalid', { exact: true })).toBeVisible()
    await screenshot('07-two-saved-accounts')
    await section(page!).getByRole('button', { name: 'first@example.invalid', exact: true }).click()
    await expect(
      section(page!).getByRole('button', { name: /first@example.invalid/ })
    ).toContainText('当前')
    result.runtimeAndOAuthRetry = true
    result.accountSwitch = true
    result.network = await app!.evaluate(() => {
      const fixture = (globalThis as any).antigravityUiFixture
      return { manifests: fixture.manifests, archives: fixture.archives, opened: fixture.opened }
    })
    assert.equal((result.network as any).archives, 1)
    await close()
    await launch(false)
    await expect(
      section(page!).getByRole('button', { name: /first@example.invalid/ })
    ).toContainText('当前')
    await expect(section(page!).getByText('second@example.invalid', { exact: true })).toBeVisible()
    await screenshot('08-after-restart')
    result.persistedAfterRestart = true
    result.hiddenWindow = true
    assert.deepEqual(errors, [])
    result.passed = true
  } catch (error) {
    result.failure = String(error)
    if (page) {
      result.visibleText = await page
        .locator('body')
        .innerText({ timeout: 2000 })
        .catch(() => '')
      await screenshot('failure').catch(() => {})
    }
    throw error
  } finally {
    await close()
    result.errors = errors
    rmSync(temporary, { recursive: true, force: true })
    result.cleanedUp = true
    writeFileSync(path.join(output, 'ui-verification.json'), JSON.stringify(result, null, 2) + '\n')
  }
  console.log(JSON.stringify(result, null, 2))
}

const keepAlive = setInterval(() => {}, 1000)
void main()
  .catch((error: unknown) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
