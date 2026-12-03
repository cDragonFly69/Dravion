import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { getE2ECompletedOnboardingProfile } from '../../../../tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import {
  createElectronHomeIsolation,
  assertElectronResolvedIsolatedHome
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import {
  getElectronIsolatedKeychainArgs,
  getOrcaElectronLaunchArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import { createDefaultLocalOrcaProfile } from '../../../../src/shared/orca-profiles/orca-profiles'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes'

const root = process.cwd()
const packagedApp = process.argv[2]
const evidence = path.join(import.meta.dirname, packagedApp ? 'packaged' : 'app')
mkdirSync(evidence, { recursive: true })
const temporary = mkdtempSync('/private/tmp/dravion-code-theme-avatar-test-')
const profile = path.join(temporary, 'profile')
const isolation = createElectronHomeIsolation({
  inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'zh_CN.UTF-8' },
  launchEnv: {},
  extraEnv: {},
  userDataDir: profile
})
const tracker = createOwnedProcessTracker(temporary)
const seed = getE2ECompletedOnboardingProfile()
const data = {
  ...seed,
  settings: {
    ...seed.settings,
    theme: 'light',
    uiLanguage: 'zh',
    experimentalAppRail: true,
    floatingTerminalEnabled: false,
    pluginSystemEnabled: false,
    telemetry: { ...seed.settings.telemetry, optedIn: false }
  }
}
writeFileSync(path.join(profile, 'orca-data.json'), JSON.stringify(data))
const cloud = {
  cloudProfileId: 'fixture-cloud',
  userId: 'fixture-user',
  email: 'alex@example.test',
  displayName: 'Alex Chen',
  linkedAt: 1
}
const account = { ...createDefaultLocalOrcaProfile(Date.now()), kind: 'cloud-linked', cloud }
const firstAvatar = 'https://avatars.githubusercontent.com/u/1?v=4'
const nextAvatar = 'https://avatars.githubusercontent.com/u/2?v=4'
const record: Record<string, any> = {
  passed: false,
  syntheticAccount: true,
  realAccountAccessed: false,
  checks: [],
  errors: []
}
let app: ElectronApplication | undefined
let page: Page | undefined
const onUnhandled = (error: unknown) => record.errors.push(String(error))
process.on('unhandledRejection', onUnhandled)
const keepAlive = setInterval(() => {}, 1000)
try {
  app = await _electron.launch({
    ...(packagedApp ? { executablePath: path.join(packagedApp, 'Contents/MacOS/Tavro') } : {}),
    args: [
      ...(packagedApp
        ? [...getElectronIsolatedKeychainArgs(), '-ApplePersistenceIgnoreState', 'YES']
        : getOrcaElectronLaunchArgs(path.join(root, 'out/main/index.js'), false)),
      `--user-data-dir=${profile}`
    ],
    env: {
      ...isolation.env,
      ORCA_BACKGROUND_LAUNCH: '1',
      ORCA_E2E_HEADLESS: '1',
      ORCA_CLOUD_API_URL: 'https://auth.example.test',
      ORCA_CLOUD_CLIENT_ID: 'fixture'
    },
    timeout: 30_000
  })
  tracker.observe()
  page = await app.firstWindow({ timeout: 30_000 })
  page.setDefaultTimeout(12_000)
  page.on('pageerror', (error) => record.errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 960 })
  assertElectronResolvedIsolatedHome(
    await app.evaluate(({ app }) => app.getPath('home')),
    isolation
  )
  record.identity = await app.evaluate(({ app, BrowserWindow }) => ({
    name: app.getName(),
    version: app.getVersion(),
    packaged: app.isPackaged,
    visibleWindows: BrowserWindow.getAllWindows().filter((window) => window.isVisible()).length
  }))
  assert.equal(record.identity.visibleWindows, 0)
  await app.evaluate('globalThis.__name = (value) => value')
  const ciphertext = await app.evaluate(
    ({ safeStorage }, cloud) =>
      safeStorage
        .encryptString(
          JSON.stringify({
            accessToken: 'fixture-access',
            refreshToken: 'fixture-refresh',
            expiresAt: Date.now() + 3_600_000,
            identity: { userId: cloud.userId, cloudProfileId: cloud.cloudProfileId },
            capabilities: { flags: {}, refreshedAt: 1 }
          })
        )
        .toString('base64'),
    cloud
  )
  const accountDir = path.join(profile, 'profiles', account.id)
  mkdirSync(accountDir, { recursive: true })
  writeFileSync(
    path.join(profile, 'orca-profile-index.json'),
    JSON.stringify({ schemaVersion: 1, activeProfileId: account.id, profiles: [account] })
  )
  writeFileSync(
    path.join(accountDir, 'account-session.json.enc'),
    JSON.stringify({
      version: 1,
      format: 'electron-safe-storage-v1',
      savedAt: Date.now(),
      ciphertext
    })
  )
  await app.evaluate(
    (_electron, { cloud, firstAvatar }) => {
      const originalFetch = globalThis.fetch
      const fixture = {
        cloud: { ...cloud, avatarUrl: firstAvatar },
        requests: [] as string[],
        fail: false
      }
      Object.assign(globalThis, { __avatarFixture: fixture })
      globalThis.fetch = async (input, init) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
        if (url.startsWith('https://auth.example.test/')) {
          fixture.requests.push(new URL(url).pathname)
          if (url.endsWith('/logout')) return Response.json({})
          if (fixture.fail) return Response.json({ error: 'fixture-unavailable' }, { status: 503 })
          return Response.json({
            cloud: fixture.cloud,
            capabilities: { flags: {}, refreshedAt: Date.now() }
          })
        }
        return originalFetch(input, init)
      }
    },
    { cloud, firstAvatar }
  )
  await page.route('https://avatars.githubusercontent.com/**', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" rx="32" fill="#5266b8"/><circle cx="32" cy="24" r="10" fill="white"/><path d="M12 56a20 20 0 0140 0" fill="white"/></svg>'
    })
  )
  await page.reload()
  const rail = page.locator('[data-app-rail-item="account"]')
  await rail.waitFor()
  const cached = await page.evaluate(() => window.api.orcaProfiles.authStatus())
  assert.equal(cached.state, 'connected')
  assert.equal(cached.cloud?.avatarUrl, undefined)
  await expect(rail.locator('img')).toHaveCount(0)
  const openAccount = async () => {
    await rail.click()
    await page!.getByRole('menuitem', { name: /^设置/ }).click()
    await page!.getByRole('button', { name: 'Tavro 账户', exact: true }).click()
    await expect(page!.getByRole('heading', { name: 'Tavro 账户', exact: true })).toBeVisible()
  }
  const assertFaces = async (url: string) => {
    const faces = page!.locator(`img[src="${url}"]`)
    await expect(faces).toHaveCount(2)
    await expect
      .poll(() =>
        faces.evaluateAll((images) =>
          images.every(
            (image) =>
              (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0
          )
        )
      )
      .toBe(true)
    const sizes = await faces.evaluateAll((images) =>
      images.map((image) => Math.round(image.getBoundingClientRect().width))
    )
    assert.deepEqual(
      sizes.sort((a, b) => a - b),
      [32, 44]
    )
  }
  await openAccount()
  await assertFaces(firstAvatar)
  const saved = JSON.parse(readFileSync(path.join(profile, 'orca-profile-index.json'), 'utf8'))
  assert.equal(saved.profiles.find((entry) => entry.id === account.id).cloud.avatarUrl, firstAvatar)
  record.checks.push(
    'Opening account settings refreshes missing legacy metadata through actual IPC, persists it and loads both 32px/44px avatars'
  )
  await page.screenshot({ path: path.join(evidence, 'account-light.png'), animations: 'disabled' })
  await rail.click()
  await expect(page.getByRole('menu').locator('img')).toHaveAttribute('src', firstAvatar)
  await page.screenshot({
    path: path.join(evidence, 'account-menu-light.png'),
    animations: 'disabled'
  })
  await page.keyboard.press('Escape')
  await app.evaluate(
    'globalThis.__avatarFixture.cloud.avatarUrl = "https://avatars.githubusercontent.com/u/2?v=4"'
  )
  await page.getByRole('button', { name: '通用', exact: true }).click()
  await page.getByRole('button', { name: 'Tavro 账户', exact: true }).click()
  await assertFaces(nextAvatar)
  await page.evaluate(() => window.api.settings.set({ theme: 'dark' }))
  await page.reload()
  await openAccount()
  await assertFaces(nextAvatar)
  await page.screenshot({ path: path.join(evidence, 'account-dark.png'), animations: 'disabled' })
  record.checks.push(
    'Avatar updates on reopening settings; account menu shares the image; image persists across renderer reload and themes'
  )
  await app.evaluate('globalThis.__avatarFixture.fail = true')
  await page.getByRole('button', { name: '通用', exact: true }).click()
  await page.getByRole('button', { name: 'Tavro 账户', exact: true }).click()
  await expect(page.getByText(/orca_cloud_request_failed_503/)).toBeVisible()
  await assertFaces(nextAvatar)
  record.checks.push(
    'Cloud refresh failure remains explicit and retains the previous account image'
  )
  await app.evaluate('globalThis.__avatarFixture.fail = false')
  await page.getByRole('button', { name: '退出登录', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: '退出登录', exact: true }).click()
  await expect(rail.locator('img')).toHaveCount(0)
  await expect(page.locator(`img[src="${nextAvatar}"]`)).toHaveCount(0)
  record.checks.push('Signing out clears account avatars on both surfaces')
  record.requests = await app.evaluate('globalThis.__avatarFixture.requests')
  assert.deepEqual(record.errors, [])
  record.passed = true
} catch (error) {
  record.error = error instanceof Error ? error.stack : String(error)
  if (page) await page.screenshot({ path: path.join(evidence, 'failure.png') }).catch(() => {})
} finally {
  if (app)
    await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile }).catch((error) => {
      record.closeError = String(error)
    })
  const cleanup = await tracker.cleanup(profile)
  record.remainingProcesses = cleanup.remaining.length
  rmSync(temporary, { recursive: true, force: true })
  record.temporaryRemoved = !existsSync(temporary)
  clearInterval(keepAlive)
  process.off('unhandledRejection', onUnhandled)
  writeFileSync(path.join(evidence, 'result.json'), JSON.stringify(record, null, 2) + '\n')
  console.log(JSON.stringify(record))
  process.exitCode = record.passed ? 0 : 1
}
