import assert from 'node:assert/strict'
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
import path from 'node:path'
import { getE2ECompletedOnboardingProfile } from '../../../../tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import {
  assertElectronResolvedIsolatedHome,
  createElectronHomeIsolation
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { getOrcaElectronLaunchArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = process.cwd()
const evidence = path.resolve(process.argv[3] ?? path.join(root, 'docs/reports/assets/2026-11-27-translation-settings-shortcut'))
const builtApp = path.resolve(process.argv[2] ?? '.cache/translation-settings')
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')
const quote = (value: string) => `'${value.replaceAll("'", "'\\''")}'`

async function main() {
  const temporary = mkdtempSync('/private/tmp/dravion-translation-settings-')
  const userDataDir = path.join(temporary, 'profile')
  const repo = path.join(temporary, 'translation-fixture')
  const launchLog = path.join(temporary, 'stub.jsonl')
  for (const directory of [userDataDir, repo, evidence]) mkdirSync(directory, { recursive: true })
  writeFileSync(path.join(repo, 'README.md'), '# Translation settings fixture\n')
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
    if (!existsSync(path.join(builtApp, directory)))
      symlinkSync(path.join(root, directory), path.join(builtApp, directory))
  }
  const command = [
    process.execPath,
    path.join(root, 'tests/e2e/fixtures/structured-claude-stub.cjs'),
    launchLog
  ]
    .map(quote)
    .join(' ')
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
  const record: Record<string, unknown> = {
    build: builtApp,
    viewport: { width: 1280, height: 860 },
    realModelCalls: 0,
    agent: 'existing structured Claude stub',
    translation: 'real local IPC, missing source'
  }
  const errors: string[] = []
  let app, page, processHandle
  try {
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
      if ('error' in added) throw new Error(added.error)
      await window.api.worktrees.create({
        repoId: added.repo.id,
        name: 'translation-smoke',
        baseBranch: 'main',
        setupDecision: 'skip'
      })
    }, repo)
    await page.reload()
    await page.getByText('translation-smoke', { exact: true }).first().click()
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
    await page.evaluate(() => window.api.nativeChatTranslation!.setFlag('outgoing', true))
    const draft = '你好，请保留这条草稿。'
    const notice = page
      .locator('[data-notice-kind="error"]')
      .filter({ hasText: '请在聊天设置中选择翻译 API。' })
    const settings = notice.getByRole('button', { name: '设置', exact: true })
    await editor.fill(draft)
    await page.getByRole('button', { name: '发送', exact: true }).click()
    await expect(settings).toBeVisible()
    await expect(editor).toHaveText(draft)
    const buttons = await notice.getByRole('button').allTextContents()
    assert.equal(buttons[0], '设置')
    assert.equal(buttons.length, 2)
    record.settingsBeforeDismiss = true
    await page.mouse.move(600, 300)
    await page.screenshot({
      path: path.join(evidence, 'error-with-settings.png'),
      animations: 'disabled'
    })
    await notice.screenshot({
      path: path.join(evidence, 'settings-button.png'),
      animations: 'disabled'
    })
    await settings.click()
    const translation = page.locator('#chat-translation')
    await expect(
      translation.getByRole('button', { name: '添加翻译 API', exact: true })
    ).toBeInViewport()
    record.deepLinkVisible = true
    await page.screenshot({
      path: path.join(evidence, 'translation-settings.png'),
      animations: 'disabled'
    })
    await page.getByRole('button', { name: '关闭设置', exact: true }).click()
    await expect(editor).toHaveText(draft)
    record.draftPreserved = true
    await page.setViewportSize({ width: 900, height: 640 })
    await expect(settings).toBeInViewport()
    await settings.focus()
    await page.keyboard.press('Enter')
    await expect(
      translation.getByRole('button', { name: '添加翻译 API', exact: true })
    ).toBeInViewport()
    record.keyboardAndNarrowWindow = true
    await page.getByRole('button', { name: '关闭设置', exact: true }).click()
    await notice.getByRole('button', { name: /忽略|关闭|Dismiss/ }).click()
    await expect(notice).toHaveCount(0)
    await expect(editor).toHaveText(draft)
    record.dismissPreservesDraft = true
    const sent = readFileSync(launchLog.replace(/\.jsonl$/, '-inputs.jsonl'), 'utf8')
    assert.ok(!sent.includes(draft))
    record.failedTranslationNotSent = true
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
    if (app) await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: userDataDir })
    record.processExited =
      !processHandle || processHandle.exitCode !== null || processHandle.signalCode !== null
    rmSync(temporary, { recursive: true, force: true })
    record.profileRemoved = !existsSync(temporary)
    writeFileSync(path.join(evidence, 'ui-result.json'), JSON.stringify(record, null, 2) + '\n')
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
