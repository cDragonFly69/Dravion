import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import { getE2ECompletedOnboardingProfile } from '../../../../tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import {
  assertElectronResolvedIsolatedHome,
  createElectronHomeIsolation
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { getOrcaElectronLaunchArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import { createDefaultLocalOrcaProfile } from '../../../../src/shared/orca-profiles/orca-profiles'

const root = process.cwd()
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-ui-readability-avatar')
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')
const appIndex = process.argv.indexOf('--app')
const packagedApp = appIndex >= 0 ? process.argv[appIndex + 1] : undefined
assert.ok(!packagedApp || path.isAbsolute(packagedApp))
const prefix = packagedApp ? 'packaged-' : ''

async function main() {
  const temporary = mkdtempSync('/private/tmp/dravion-readable-ui-')
  const profile = path.join(temporary, 'profile')
  const repo = path.join(temporary, 'readability-project')
  mkdirSync(profile)
  mkdirSync(repo)
  const git = (...args: string[]) =>
    execFileSync('/usr/bin/git', args, {
      cwd: repo,
      encoding: 'utf8',
      env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' }
    }).trim()
  git('init', '-b', 'main')
  git('config', 'user.name', 'UI Acceptance')
  git('config', 'user.email', 'ui@example.test')
  for (let i = 0; i < 72; i++)
    writeFileSync(
      path.join(repo, `example-${String(i).padStart(2, '0')}.ts`),
      `export const number = ${i}\n`
    )
  git('add', '.')
  git('commit', '-m', 'Seed isolated UI fixture')
  for (let i = 0; i < 72; i++)
    writeFileSync(
      path.join(repo, `example-${String(i).padStart(2, '0')}.ts`),
      `export const number = ${i + 1}\n`
    )
  const cloud = {
    cloudProfileId: 'fixture-profile',
    userId: 'fixture-user',
    email: 'alex@example.test',
    displayName: 'Alex Chen',
    linkedAt: 1
  }
  const avatarUrl = 'https://avatars.githubusercontent.com/u/1?v=4'
  const account = { ...createDefaultLocalOrcaProfile(Date.now()), kind: 'cloud-linked', cloud }
  const seed = getE2ECompletedOnboardingProfile()
  const data = {
    ...seed,
    ui: {
      ...seed.ui,
      rightSidebarOpen: true,
      rightSidebarWidth: 380,
      sidebarWidth: 320,
      statusBarVisible: true,
      hideDefaultBranchWorkspace: false
    },
    settings: {
      ...seed.settings,
      theme: 'light',
      uiLanguage: 'zh',
      experimentalAppRail: true,
      floatingTerminalEnabled: false,
      telemetry: { ...seed.settings.telemetry, optedIn: false }
    }
  }
  const accountDir = path.join(profile, 'profiles', account.id)
  mkdirSync(accountDir, { recursive: true })
  writeFileSync(path.join(accountDir, 'orca-data.json'), JSON.stringify(data))
  if (!packagedApp) {
    writeFileSync(
      path.join(profile, 'orca-profile-index.json'),
      JSON.stringify({ schemaVersion: 1, activeProfileId: account.id, profiles: [account] })
    )
    writeFileSync(
      path.join(accountDir, 'account-session.json.enc'),
      JSON.stringify({
        version: 1,
        format: 'dev-plaintext-v1',
        savedAt: Date.now(),
        session: {
          accessToken: 'synthetic-ui-token',
          refreshToken: 'synthetic-ui-refresh',
          expiresAt: Date.now() + 3600000,
          identity: { cloudProfileId: cloud.cloudProfileId, userId: cloud.userId },
          capabilities: { flags: {}, refreshedAt: 1 }
        }
      })
    )
  } else {
    writeFileSync(path.join(profile, 'orca-data.json'), JSON.stringify(data))
  }
  const requests: string[] = []
  const server = createServer((req, res) => {
    requests.push(req.url ?? '')
    if (req.url !== '/v1/desktop/auth/capabilities') {
      res.writeHead(404).end()
      return
    }
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(
      JSON.stringify({
        cloud: { ...cloud, avatarUrl },
        capabilities: { flags: {}, refreshedAt: Date.now() }
      })
    )
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const isolation = createElectronHomeIsolation({
    inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'zh_CN.UTF-8' },
    launchEnv: {},
    extraEnv: {},
    userDataDir: profile
  })
  const record: Record<string, any> = {
    viewport: { width: 1440, height: 900 },
    checks: [],
    syntheticAccount: !packagedApp,
    realModelMessages: 0
  }
  const errors: string[] = []
  let app, page, handle
  try {
    app = await _electron.launch({
      ...(packagedApp ? { executablePath: path.join(packagedApp, 'Contents/MacOS/Dravion') } : {}),
      args: packagedApp
        ? ['--password-store=basic', '--use-mock-keychain', '-ApplePersistenceIgnoreState', 'YES']
        : getOrcaElectronLaunchArgs(path.join(root, 'out/main/index.js'), false),
      env: {
        ...isolation.env,
        ORCA_BACKGROUND_LAUNCH: '1',
        ORCA_E2E_HEADLESS: '1',
        NODE_ENV: packagedApp ? 'production' : 'development',
        ...(!packagedApp
          ? {
              ORCA_CLOUD_API_URL: `http://127.0.0.1:${address.port}`,
              ORCA_CLOUD_CLIENT_ID: 'ui-fixture',
              ORCA_CLOUD_ALLOW_PLAINTEXT_SESSION: '1'
            }
          : {})
      },
      timeout: 45000
    })
    handle = app.process()
    assertElectronResolvedIsolatedHome(
      await app.evaluate(({ app }) => app.getPath('home')),
      isolation
    )
    record.identity = await app.evaluate(({ app }) => ({
      name: app.getName(),
      version: app.getVersion(),
      packaged: app.isPackaged
    }))
    page = await app.firstWindow({ timeout: 30000 })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize(record.viewport)
    await page.route('https://avatars.githubusercontent.com/**', (route) =>
      route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" rx="32" fill="#347358"/><circle cx="32" cy="24" r="10" fill="white"/><path d="M12 56a20 20 0 0140 0" fill="white"/></svg>'
      })
    )
    await page.locator('[data-app-rail-item="account"]').waitFor()
    record.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
    assert.equal(record.hidden, true)
    record.navigation = await page.locator('button[data-app-rail-item]').evaluateAll((buttons) =>
      buttons
        .map((button) => ({
          item: button.getAttribute('data-app-rail-item'),
          width: button.getBoundingClientRect().width,
          height: button.getBoundingClientRect().height,
          glyphWidth: button.querySelector('svg')?.getBoundingClientRect().width
        }))
        .filter((button) => button.width > 0)
    )
    assert.ok(record.navigation.length > 0)
    assert.ok(record.navigation.every((button) => button.width >= 44 && button.height >= 44))
    assert.ok(
      record.navigation
        .filter((button) => button.glyphWidth !== undefined)
        .every((button) => button.glyphWidth >= 24)
    )
    record.checks.push(
      'Navigation has 44px click targets and 24px glyphs in the actual application'
    )
    if (!packagedApp) {
      const refreshed = await page.evaluate(() => window.api.orcaProfiles.refreshAuth())
      assert.equal(refreshed.status, 'refreshed')
      assert.equal(refreshed.auth.cloud.avatarUrl, avatarUrl)
      await expect(page.locator('[data-app-rail-item="account"] img')).toHaveAttribute(
        'src',
        avatarUrl
      )
      const saved = JSON.parse(readFileSync(path.join(profile, 'orca-profile-index.json'), 'utf8'))
      assert.equal(saved.profiles.find((item) => item.id === account.id).cloud.avatarUrl, avatarUrl)
      record.checks.push(
        'Real IPC refresh receives the synthetic cloud avatar, persists it, and notifies the renderer'
      )
      await page.locator('[data-app-rail-item="account"]').click({ position: { x: 2, y: 22 } })
      await expect(page.getByRole('menu').locator('img')).toHaveAttribute('src', avatarUrl)
      await page.screenshot({
        path: path.join(evidence, 'electron-account-light.png'),
        animations: 'disabled'
      })
      await page.keyboard.press('Escape')
      await page.reload()
      await expect(page.locator('[data-app-rail-item="account"] img')).toHaveAttribute(
        'src',
        avatarUrl
      )
      record.checks.push(
        'The persisted avatar survives renderer reload; rail and menu use the same URL'
      )
    }
    const added = await page.evaluate(
      async (repoPath) => window.api.repos.add({ path: repoPath }),
      repo
    )
    assert.ok(!('error' in added), JSON.stringify(added))
    await page.evaluate(async (repoId) => {
      await window.api.repos.update({ repoId, updates: { externalWorktreeVisibility: 'show' } })
      await window.api.worktrees.listDetected({ repoId })
      await window.api.ui.set({ lastActiveRepoId: repoId, hideDefaultBranchWorkspace: false })
    }, added.repo.id)
    await page.reload()
    await page.getByText('main', { exact: true }).first().click()
    await page
      .getByRole('button', { name: /Source Control|源代码控制/ })
      .first()
      .click()
    const rows = page.locator('[data-testid="source-control-entry"]')
    await rows.first().waitFor({ timeout: 30000 })
    const firstPath = await rows.first().getAttribute('data-source-control-path')
    const first = page.locator(
      `[data-testid="source-control-entry"][data-source-control-path="${firstPath}"][data-source-control-area="unstaged"]`
    )
    await first.hover()
    record.row = {
      height: await first.evaluate((el) => el.getBoundingClientRect().height),
      filenameFont: await first
        .getByText(firstPath, { exact: true })
        .evaluate((el) => getComputedStyle(el).fontSize)
    }
    assert.ok(record.row.height >= 36)
    assert.equal(record.row.filenameFont, '14px')
    const stage = first.getByRole('button', { name: /^Stage$|^暂存$/ })
    await stage.click({ position: { x: 2, y: 16 } })
    await expect.poll(() => git('diff', '--cached', '--name-only')).toBe(firstPath)
    const staged = page.locator(
      `[data-testid="source-control-entry"][data-source-control-path="${firstPath}"][data-source-control-area="staged"]`
    )
    await staged.waitFor()
    await staged.hover()
    const unstage = staged.getByRole('button', { name: /^Unstage$|^取消暂存$/ })
    await unstage.focus()
    await unstage.press('Enter')
    await expect.poll(() => git('diff', '--cached', '--name-only')).toBe('')
    assert.equal(git('diff', '--name-only').split('\n').length, 72)
    record.checks.push(
      'Stage at the button edge and keyboard Unstage change the real isolated Git index; 72 edits remain'
    )
    for (const theme of ['light', 'dark']) {
      await page.evaluate((theme) => window.api.settings.set({ theme }), theme)
      await page.reload()
      await page.waitForFunction(
        (theme) => document.documentElement.classList.contains('dark') === (theme === 'dark'),
        theme
      )
      await rows.first().waitFor()
      await page.screenshot({
        path: path.join(evidence, `${prefix}electron-workspace-${theme}.png`),
        animations: 'disabled'
      })
    }
    const lastPath = 'example-71.ts'
    await rows.first().evaluate((element) => {
      let parent = element.parentElement
      while (parent && !['auto', 'scroll'].includes(getComputedStyle(parent).overflowY))
        parent = parent.parentElement
      if (!parent) throw new Error('No file list scroller')
      parent.scrollTop = parent.scrollHeight
    })
    await page.locator(`[data-source-control-path="${lastPath}"]`).waitFor()
    await page.locator(`[data-source-control-path="${lastPath}"]`).scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(evidence, `${prefix}electron-git-last-row.png`),
      animations: 'disabled'
    })
    record.checks.push('Virtualized file list can scroll to the 72nd changed file')
    record.status = await page
      .locator('[data-orca-status-bar]')
      .evaluate((bar) => ({
        height: bar.getBoundingClientRect().height,
        font: getComputedStyle(bar).fontSize,
        buttons: [...bar.querySelectorAll('button')]
          .map((button) => ({
            width: button.getBoundingClientRect().width,
            height: button.getBoundingClientRect().height
          }))
          .filter((bounds) => bounds.width > 0)
      }))
    assert.ok(record.status.height >= 40)
    assert.equal(record.status.font, '13px')
    assert.ok(record.status.buttons.every((bounds) => bounds.height >= 36))
    record.checks.push('Actual status bar is at least 40px with 13px text and 36px button heights')
    await page.setViewportSize({ width: 1000, height: 680 })
    await page.screenshot({
      path: path.join(evidence, `${prefix}electron-workspace-narrow.png`),
      animations: 'disabled'
    })
    if (!packagedApp) {
      await page.locator('[data-app-rail-item="account"]').click()
      await page.getByRole('menuitem', { name: /^退出登录|^Sign out/ }).click()
      await page
        .getByRole('dialog')
        .getByRole('button', { name: /^退出登录$|^Sign out$/ })
        .click()
      await expect(page.locator('[data-app-rail-item="account"] img')).toHaveCount(0)
      const saved = JSON.parse(readFileSync(path.join(profile, 'orca-profile-index.json'), 'utf8'))
      assert.ok(!saved.profiles.find((item) => item.id === account.id).cloud)
      record.checks.push('Real sign-out clears the synthetic cloud profile and account image')
    }
    record.hiddenAfter = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
    assert.equal(record.hiddenAfter, true)
    assert.deepEqual(errors, [])
    record.passed = true
  } catch (error) {
    record.failure = String(error)
    if (page) {
      record.dom = await page
        .locator('body')
        .innerText()
        .catch(() => '')
      await page
        .screenshot({ path: path.join(evidence, `${prefix}electron-failure.png`) })
        .catch(() => {})
    }
    throw error
  } finally {
    if (app) await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile })
    record.processExited = !handle || handle.exitCode !== null || handle.signalCode !== null
    await new Promise<void>((resolve) => server.close(() => resolve()))
    rmSync(temporary, { recursive: true, force: true })
    record.profileRemoved = !existsSync(temporary)
    record.pageErrors = errors
    record.authRequests = requests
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
const keepAlive = setInterval(() => {}, 1000)
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
