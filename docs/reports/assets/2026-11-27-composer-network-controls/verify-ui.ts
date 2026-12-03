import assert from 'node:assert/strict'
import { verifyNetwork } from './verify-network'
import { createServer, createConnection } from 'node:net'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { createRequire } from 'node:module'
import { DatabaseSync } from 'node:sqlite'
import path from 'node:path'
import { getE2ECompletedOnboardingProfile } from '../../../../tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import {
  assertElectronResolvedIsolatedHome,
  createElectronHomeIsolation
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { getOrcaElectronLaunchArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = process.cwd()
const evidence = path.resolve(
  process.argv[3] ?? path.join(root, 'docs/reports/assets/2026-11-27-composer-network-controls')
)
const builtApp = path.resolve(process.argv[2] ?? '.dravion/composer-network')
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')
const quote = (value: string) => `'${value.replaceAll("'", "'\\''")}'`

async function main() {
  const temporary = mkdtempSync('/private/tmp/dravion-composer-network-')
  const userDataDir = path.join(temporary, 'profile')
  const repo = path.join(temporary, 'controls-fixture')
  const launchLog = path.join(temporary, 'stub.jsonl')
  const fixtureCli = path.join(temporary, 'models-stub.cjs')
  writeFileSync(
    fixtureCli,
    readFileSync(
      path.join(root, 'tests/e2e/fixtures/structured-claude-stub.cjs'),
      'utf8'
    ).replaceAll("model: 'claude-fake'", "model: 'claude-sonnet-4-6'")
  )
  const sockets = new Set<ReturnType<typeof createConnection>>()
  const server = createServer((socket) => {
    sockets.add(socket)
    socket.on('data', () => socket.write('network-ui-fixture'))
    socket.on('close', () => sockets.delete(socket))
  })
  let client: ReturnType<typeof createConnection> | undefined
  for (const directory of [userDataDir, repo, evidence]) {
    mkdirSync(directory, { recursive: true })
  }
  writeFileSync(path.join(repo, 'README.md'), '# Composer controls fixture\n')
  const git = (args: string[]) =>
    execFileSync('git', args, {
      cwd: repo,
      env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' },
      stdio: 'pipe'
    })
  git(['init', '-b', 'main'])
  git(['add', 'README.md'])
  git([
    '-c',
    'user.name=UI fixture',
    '-c',
    'user.email=fixture@example.invalid',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-m',
    'fixture'
  ])
  copyFileSync(path.join(root, 'package.json'), path.join(builtApp, 'package.json'))
  for (const directory of ['node_modules', 'resources', 'src', 'config', 'cloud', 'native']) {
    if (!existsSync(path.join(builtApp, directory))) {
      symlinkSync(path.join(root, directory), path.join(builtApp, directory))
    }
  }
  const command = [process.execPath, fixtureCli, launchLog].map(quote).join(' ')
  const seed = getE2ECompletedOnboardingProfile()
  writeFileSync(
    path.join(userDataDir, 'orca-data.json'),
    JSON.stringify({
      ...seed,
      settings: {
        ...seed.settings,
        uiLanguage: 'zh',
        theme: 'dark',
        experimentalAppRail: true,
        agentDefaultSurface: 'chat',
        nativeChatAutoName: false,
        nativeChatProviders: { claude: true },
        agentCmdOverrides: { claude: command }
      }
    })
  )
  const isolation = createElectronHomeIsolation({
    inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'zh_CN.UTF-8' },
    launchEnv: {},
    extraEnv: {},
    userDataDir
  })
  // The model picker reads the configured provider catalog independently of the active CLI.
  mkdirSync(path.join(isolation.isolatedHome, '.cc-switch'))
  const database = new DatabaseSync(path.join(isolation.isolatedHome, '.cc-switch/cc-switch.db'))
  try {
    database.exec(
      'CREATE TABLE providers (id TEXT, app_type TEXT, name TEXT, is_current INTEGER, sort_index INTEGER, created_at INTEGER, settings_config TEXT, category TEXT)'
    )
    database.prepare('INSERT INTO providers VALUES (?,?,?,?,?,?,?,?)').run(
      'models',
      'claude',
      'Fixture models',
      1,
      0,
      1,
      JSON.stringify({
        env: {
          ANTHROPIC_AUTH_TOKEN: 'fixture-only-not-a-real-key',
          ANTHROPIC_BASE_URL: 'https://fixture.invalid'
        },
        modelCatalog: {
          models: [
            { id: 'claude-sonnet-4-6', displayName: 'Claude Sonnet 4.6' },
            { id: 'gpt-5.5', displayName: 'GPT-5.5' }
          ]
        }
      }),
      null
    )
  } finally {
    database.close()
  }
  const record: Record<string, unknown> = {
    build: builtApp,
    viewport: { width: 1280, height: 860 },
    realModelCalls: 0,
    agent: 'existing structured Claude stub',
    networkValidationPlan:
      'real macOS sampling filtered to a test loopback socket; explicitly simulated managed rows for route/error/lifecycle checks'
  }
  const errors: string[] = []
  let app, page, processHandle
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject)
      server.listen(0, '127.0.0.1', resolve)
    })
    const address = server.address()
    assert(address && typeof address !== 'string')
    client = createConnection(address.port, '127.0.0.1')
    client.on('data', () => {})
    await new Promise<void>((resolve, reject) => {
      client!.once('connect', resolve)
      client!.once('error', reject)
    })
    client.write('fixture-network-request')
    app = await _electron.launch({
      args: getOrcaElectronLaunchArgs(path.join(builtApp, 'out/main/index.js'), false),
      env: {
        ...isolation.env,
        ORCA_BACKGROUND_LAUNCH: '1',
        ORCA_E2E_HEADLESS: '1',
        NODE_ENV: 'development'
      },
      timeout: 45_000
    })
    processHandle = app.process()
    assertElectronResolvedIsolatedHome(
      await app.evaluate(({ app }) => app.getPath('home')),
      isolation
    )
    page = await app.firstWindow({ timeout: 30_000 })
    page.setDefaultTimeout(20_000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize(record.viewport)
    await page.waitForFunction(() => Boolean(window.api?.repos))
    await page.evaluate(async (command) => {
      await window.api.settings.set({
        agentDefaultSurface: 'chat',
        nativeChatProviders: { claude: true },
        nativeChatAutoName: false,
        agentCmdOverrides: { claude: command }
      })
    }, command)
    record.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((win) => !win.isVisible())
    )
    assert.equal(record.hidden, true)
    await page.evaluate(async (projectPath) => {
      const added = await window.api.repos.add({ path: projectPath })
      if ('error' in added) {
        throw new Error(added.error)
      }
      await window.api.worktrees.create({
        repoId: added.repo.id,
        name: 'controls-smoke',
        baseBranch: 'main',
        setupDecision: 'skip'
      })
    }, repo)
    await page.reload()
    await page.getByText('controls-smoke', { exact: true }).first().click()
    await page.getByRole('button', { name: '新标签页', exact: true }).click()
    await page
      .getByRole('menuitem', { name: /Claude/ })
      .first()
      .click()
    const editor = page.locator('[data-native-chat-root] [contenteditable="true"]').first()
    await editor.fill('Fixture readiness')
    await page.getByRole('button', { name: '发送', exact: true }).click()
    await expect(page.getByText('Stub reply.', { exact: true }).first()).toBeVisible({
      timeout: 30_000
    })

    const permissions = page.locator('[data-composer-control="permissions"] button').first()
    const model = page.locator('[data-composer-control="model"] button').first()
    const choosePermission = async (name: string) => {
      await permissions.click()
      await page.getByRole('menuitemradio', { name: new RegExp(name) }).click()
      await page.mouse.move(600, 300)
    }
    const settledPermissionColor = () =>
      permissions.evaluate(async (element) => {
        await Promise.all(element.getAnimations().map((animation) => animation.finished))
        return getComputedStyle(element).color
      })
    await choosePermission('请求批准')
    const neutralColor = await settledPermissionColor()
    await choosePermission('完全访问')
    await expect(permissions).toHaveAttribute('data-variant', 'ghost-warning')
    const warningColor = await settledPermissionColor()
    assert.notEqual(warningColor, neutralColor)
    await permissions.hover()
    assert.equal(await settledPermissionColor(), warningColor)
    await permissions.focus()
    assert.equal(await settledPermissionColor(), warningColor)
    record.permissionColor = {
      neutral: neutralColor,
      fullAccess: warningColor,
      hoverAndFocus: true
    }

    await expect(model.locator('[data-model-brand="anthropic"]')).toBeVisible()
    await model.click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Fixture models', exact: true })
      .click()
    const models = page.getByRole('option').filter({ has: page.locator('[data-model-brand]') })
    await expect(models.first()).toBeVisible()
    await expect(
      page
        .getByRole('option')
        .filter({ hasText: 'GPT-5.5' })
        .locator('[data-model-brand="openai"]')
        .first()
    ).toBeVisible()
    await expect(
      page
        .getByRole('option')
        .filter({ hasText: 'Claude Sonnet 4.6' })
        .locator('[data-model-brand="anthropic"]')
        .first()
    ).toBeVisible()
    await page.mouse.move(600, 300)
    await page.screenshot({ path: path.join(evidence, 'models-dark.png'), animations: 'disabled' })
    await page.keyboard.press('Escape')
    record.modelBrands = {
      composer: 'anthropic',
      menu: ['openai', 'anthropic'],
      inferredFrom: 'model IDs from an isolated CC Switch provider catalog; no provider request'
    }

    await verifyNetwork({ app, page, evidence, loopbackPort: address.port, record })
    await page.setViewportSize(record.viewport)
    await page.evaluate(() => window.__store.getState().setRightSidebarOpen(false))
    await choosePermission('请求批准')
    await expect(permissions).toHaveAttribute('data-variant', 'ghost')
    record.returnToNeutral = true
    record.hiddenAtEnd = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((win) => !win.isVisible())
    )
    assert.equal(record.hiddenAtEnd, true)
    assert.deepEqual(errors, [])
    record.pageErrors = errors
  } catch (error) {
    record.failure = String(error)
    if (page) {
      record.dom = await page
        .locator('body')
        .innerText()
        .catch(() => '')
      await page.screenshot({ path: path.join(evidence, 'failure.png') }).catch(() => {})
    }
    throw error
  } finally {
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: userDataDir })
    }
    record.processExited =
      !processHandle || processHandle.exitCode !== null || processHandle.signalCode !== null
    client?.destroy()
    for (const socket of sockets) {
      socket.destroy()
    }
    if (server.listening) {
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
    rmSync(temporary, { recursive: true, force: true })
    record.profileRemoved = !existsSync(temporary)
    writeFileSync(path.join(evidence, 'ui-result.json'), `${JSON.stringify(record, null, 2)}\n`)
  }
  assert.equal(record.processExited, true)
  console.log(JSON.stringify(record, null, 2))
}

const keepAlive = setInterval(() => {}, 1_000)
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
