import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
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
import { verifyModelCatalogError } from './verify-model-catalog-error'

const root = process.cwd()
const viewport = { width: 1280, height: 860 }
const output = path.resolve(
  process.argv[2] ?? 'docs/reports/assets/2026-12-01-chat-translation-settings-repair'
)
const before = process.argv[3] === 'before'
const draft = '你好，请保留这条草稿。'
const renderFailure = /`SelectLabel` must be used within `SelectGroup`/
const quote = (value: string) => `'${value.replaceAll("'", "'\\''")}'`
const section = (page: Page) => page.locator('#chat-translation')

async function screenshot(page: Page, name: string) {
  await page.screenshot({ path: path.join(output, `${name}.png`), animations: 'disabled' })
}

async function main() {
  assert.equal(process.env.TAVRO_BACKGROUND_LAUNCH, '1')
  const temp = mkdtempSync(path.join(tmpdir(), 'tavro-translation-ui-'))
  const userDataDir = path.join(temp, 'profile')
  const repo = path.join(temp, 'project')
  const launchLog = path.join(temp, 'claude.jsonl')
  const command = [
    process.execPath,
    path.join(root, 'tests/e2e/fixtures/structured-claude-stub.cjs'),
    launchLog
  ]
    .map(quote)
    .join(' ')
  const seed = getE2ECompletedOnboardingProfile()
  const settings = {
    uiLanguage: 'zh' as const,
    theme: 'light' as const,
    experimentalAppRail: true,
    agentDefaultSurface: 'chat' as const,
    nativeChatAutoName: false,
    nativeChatProviders: { claude: true },
    agentCmdOverrides: { claude: command },
    pluginSystemEnabled: false
  }
  const errors: string[] = []
  const crashes: string[] = []
  const result: Record<string, unknown> = { viewport, before, errors, crashes }
  let app: Awaited<ReturnType<typeof electron.launch>> | undefined
  let page: Page | undefined
  try {
    for (const dir of [repo, userDataDir, output]) {
      mkdirSync(dir, { recursive: true })
    }
    writeFileSync(path.join(repo, 'README.md'), '# Translation UI fixture\n')
    const git = (...args: string[]) =>
      execFileSync('git', args, {
        cwd: repo,
        env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' },
        stdio: 'pipe'
      })
    git('init', '-b', 'main')
    git('add', 'README.md')
    git(
      '-c',
      'user.name=UI fixture',
      '-c',
      'user.email=fixture@example.invalid',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-m',
      'fixture'
    )
    writeFileSync(
      path.join(userDataDir, 'orca-data.json'),
      JSON.stringify({
        ...seed,
        settings: { ...seed.settings, ...settings }
      })
    )
    const isolation = createElectronHomeIsolation({
      inheritedEnv: { PATH: process.env.PATH, TMPDIR: temp, LANG: 'zh_CN.UTF-8' },
      launchEnv: {},
      extraEnv: {},
      userDataDir
    })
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
    page = await app.firstWindow({ timeout: 30_000 })
    page.setDefaultTimeout(10_000)
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (
        message.type() === 'error' &&
        message.text().includes('render crash contained by boundary')
      ) {
        crashes.push(message.text())
      }
    })
    await page.setViewportSize(viewport)
    await page.waitForFunction(() => window.__store?.getState().workspaceSessionReady === true)
    result.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
    assert.equal(result.hidden, true)
    await page.evaluate(async (settings) => {
      await window.__store!.getState().updateSettings(settings)
      window.__store!.getState().openSettingsPage()
    }, settings)
    await page.getByRole('button', { name: '聊天界面', exact: true }).click()
    if (before) {
      await expect
        .poll(() => [...crashes, ...errors].some((error) => renderFailure.test(error)))
        .toBe(true)
      await screenshot(page, 'before-chat-settings')
      result.chatSettingsCrashed = true
      await page.evaluate(() => window.__store!.getState().closeSettingsPage())
    } else {
      const source = section(page).getByRole('combobox', { name: '翻译供应商' })
      await expect(source).toBeVisible()
      await source.click()
      await expect(
        page
          .getByRole('alert')
          .filter({ hasText: 'CC Switch configuration was not found on this computer.' })
      ).toBeVisible()
      await expect(page.getByRole('option', { name: '手动配置…' })).toBeVisible()
      await screenshot(page, 'chat-settings-no-providers')
      await page.getByRole('option', { name: '手动配置…' }).click()
      await expect(section(page).getByRole('textbox', { name: '配置名称' })).toBeVisible()
      await section(page).getByRole('button', { name: '取消', exact: true }).click()
      result.chatSettingsAndManualSetup = true
      await page.getByRole('button', { name: '关闭设置', exact: true }).click()
    }

    await page.evaluate(async (repo) => {
      const added = await window.api.repos.add({ path: repo })
      if ('error' in added) {
        throw new Error(added.error)
      }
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
    const send = page.getByRole('button', { name: '发送', exact: true })
    await editor.fill('Fixture readiness')
    await send.click()
    await expect(page.getByText('Stub reply.', { exact: true }).first()).toBeVisible({
      timeout: 20_000
    })
    await page.getByRole('button', { name: '翻译已关', exact: true }).click()
    await expect(page.getByRole('button', { name: '翻译已开', exact: true })).toBeVisible()
    result.toolbarToggle = true
    await editor.fill(draft)
    await send.click()
    const notice = page
      .locator('[data-notice-kind="error"]')
      .filter({ hasText: '请在聊天设置中选择翻译 API。' })
    const openFromChat = notice.getByRole('button', { name: '设置', exact: true })
    await expect(openFromChat).toBeVisible()
    const previousCrashes = [...crashes, ...errors].filter((error) =>
      renderFailure.test(error)
    ).length
    await openFromChat.click()
    if (before) {
      await expect
        .poll(() => [...crashes, ...errors].filter((error) => renderFailure.test(error)).length)
        .toBeGreaterThan(previousCrashes)
      await screenshot(page, 'before-chat-translation-link')
      result.translationLinkCrashed = true
    } else {
      await expect(section(page).getByRole('heading', { name: '聊天翻译' })).toBeInViewport()
      await screenshot(page, 'chat-translation-link')
      await verifyModelCatalogError(page, section(page), isolation.isolatedHome, () =>
        screenshot(page!, 'chat-translation-model-catalog-error')
      )
      result.modelCatalogFailureLeavesConfiguredModelsUsable = true
      await page.getByRole('button', { name: '关闭设置', exact: true }).click()
      await expect(editor).toHaveText(draft)
      assert.ok(
        !readFileSync(launchLog.replace(/\.jsonl$/, '-inputs.jsonl'), 'utf8').includes(draft)
      )
      assert.deepEqual(crashes, [])
      assert.deepEqual(errors, [])
      result.translationLinkAndDraftPreserved = true
    }
  } catch (error) {
    result.failure = String(error)
    if (page) {
      result.visibleText = await page
        .locator('body')
        .innerText({ timeout: 2000 })
        .catch(() => '')
      await screenshot(page, before ? 'before-probe-failure' : 'after-probe-failure').catch(
        () => {}
      )
    }
    throw error
  } finally {
    const child = app?.process()
    try {
      if (app) {
        await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: userDataDir })
      }
    } finally {
      result.processExited = !child || child.exitCode !== null || child.signalCode !== null
      rmSync(temp, { recursive: true, force: true })
      result.profileRemoved = true
      writeFileSync(
        path.join(output, before ? 'before.json' : 'after.json'),
        `${JSON.stringify(result, null, 2)}\n`
      )
    }
  }
  assert.equal(result.processExited, true)
  console.log(JSON.stringify(result, null, 2))
}

const keepAlive = setInterval(() => {}, 1_000)
void main()
  .catch((error: unknown) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
