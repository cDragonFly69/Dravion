import { mkdtempSync, writeFileSync, rmSync, mkdirSync, copyFileSync, symlinkSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { getE2ECompletedOnboardingProfile } from '/Users/dragonfly/codeproject/Dravion/tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import { createElectronHomeIsolation, assertElectronResolvedIsolatedHome } from '/Users/dragonfly/codeproject/Dravion/tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { getOrcaElectronLaunchArgs } from '/Users/dragonfly/codeproject/Dravion/tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '/Users/dragonfly/codeproject/Dravion/tests/e2e/desktop/electron-fixtures/electron-process-shutdown'

async function main() {
  const root = '/Users/dragonfly/codeproject/Dravion'
  const builtApp = '/private/tmp/dravion-response-built-app-final'
  const require = createRequire(path.join(root, 'package.json'))
  const { _electron, expect } = require('@stablyai/playwright-test')
  const evidence = path.join(root, 'docs/reports/assets/2026-11-27-chat-startup-and-controls')
  const temporary = mkdtempSync(path.join(tmpdir(), 'dravion-response-ui-'))
  const userDataDir = path.join(temporary, 'profile')
  const repo = path.join(temporary, 'response-controls-fixture')
  mkdirSync(userDataDir)
  mkdirSync(repo)
  writeFileSync(path.join(repo, 'README.md'), '# Controls verification\nSynthetic project for the chat controls smoke test.\n')
  const git = (args: string[]) => execFileSync('git', args, { cwd: repo, env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' }, stdio: 'pipe' })
  git(['init', '-b', 'main'])
  git(['add', 'README.md'])
  git(['-c', 'user.name=UI fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-m', 'fixture'])
  mkdirSync(builtApp, { recursive: true })
  copyFileSync(path.join(root, 'package.json'), path.join(builtApp, 'package.json'))
  for (const directory of ['node_modules', 'resources', 'src', 'config', 'cloud', 'native']) {
    if (!existsSync(path.join(builtApp, directory))) symlinkSync(path.join(root, directory), path.join(builtApp, directory))
  }
  const quote = (value: string) => `'${value.replaceAll("'", "'\\''")}'`
  const seed = getE2ECompletedOnboardingProfile()
  const launchLog = path.join(temporary, 'stub.jsonl')
  const command = [process.execPath, path.join(root, 'tests/e2e/fixtures/structured-claude-stub.cjs'), launchLog].map(quote).join(' ')
  writeFileSync(path.join(userDataDir, 'orca-data.json'), JSON.stringify({
    ...seed,
    settings: { ...seed.settings, uiLanguage: 'zh', theme: 'light', experimentalAppRail: true, nativeChatProviders: { claude: true, codex: true }, agentCmdOverrides: { claude: command } }
  }))
  const { ELECTRON_RUN_AS_NODE, ...inheritedEnv } = process.env
  const isolation = createElectronHomeIsolation({ inheritedEnv, launchEnv: {}, extraEnv: {}, userDataDir })
  let app
  let page
  let processHandle
  const errors: string[] = []
  const record: Record<string, unknown> = { build: 'production', realModelCalls: 0 }
  try {
    console.log('launching hidden isolated Electron')
    app = await _electron.launch({
      args: getOrcaElectronLaunchArgs(path.join(builtApp, 'out/main/index.js'), false),
      env: { ...isolation.env, ORCA_BACKGROUND_LAUNCH: '1', ORCA_E2E_HEADLESS: '1', NODE_ENV: 'development' },
      timeout: 30_000
    })
    processHandle = app.process()
    console.log('Electron started', processHandle.pid)
    app.on('close', () => console.log('Electron closed'))
    processHandle.on('exit', (code, signal) => console.log('Electron exit', code, signal))
    processHandle.stderr?.on('data', (bytes) => writeFileSync('/private/tmp/dravion-response-electron-stderr.txt', bytes, { flag: 'a' }))
    assertElectronResolvedIsolatedHome(await app.evaluate(({ app }) => app.getPath('home')), isolation)
    page = await app.firstWindow({ timeout: 30_000 })
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize({ width: 1280, height: 860 })
    await expect(page.locator('[data-app-rail-item="account"]')).toBeVisible()
    await page.evaluate(async (command) => {
      await window.api.settings.set({ agentDefaultSurface: 'chat', nativeChatProviders: { claude: true }, nativeChatAutoName: false, agentCmdOverrides: { claude: command } })
    }, command)
    record.testStoreAbsent = await page.evaluate(() => typeof window.__store === 'undefined')
    assert.equal(record.testStoreAbsent, true)
    record.hidden = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().every((win) => !win.isVisible()))
    assert.equal(record.hidden, true)
    record.addedRepo = await page.evaluate(async (repoPath) => {
      const result = await window.api.repos.add({ path: repoPath })
      if ('error' in result) throw new Error(result.error)
      await window.api.repos.update({ repoId: result.repo.id, updates: { externalWorktreeVisibility: 'show' } })
      return result.repo.id
    }, repo)
    console.log('synthetic project added')
    record.createdWorkspace = await page.evaluate(async (repoId) => {
      const created = await window.api.worktrees.create({ repoId, name: 'controls-smoke', baseBranch: 'main', setupDecision: 'skip' })
      return { id: created.worktree.id, name: created.worktree.name }
    }, record.addedRepo)
    console.log('synthetic workspace created')
    await page.reload({ timeout: 20_000 })
    console.log('page reloaded')
    await expect(page.getByText('response-controls-fixture', { exact: true }).first()).toBeVisible({ timeout: 30_000 })
    await expect(page.getByText('controls-smoke', { exact: true }).first()).toBeVisible({ timeout: 15_000 })
    await page.getByText('controls-smoke', { exact: true }).first().click()
    await expect(page.getByRole('button', { name: '新标签页', exact: true })).toBeVisible({ timeout: 15_000 })
    await page.getByRole('button', { name: '新标签页', exact: true }).click()
    console.log('new tab menu opened')
    console.log(await page.getByRole('menu').innerText())
    await page.getByRole('menuitem', { name: /Claude/ }).first().click()
    console.log('Claude selected')
    await expect(page.locator('[data-native-chat-root]')).toBeVisible({ timeout: 20_000 })
    console.log('chat visible')
    const sizes: Record<string, { width: number, height: number }> = {}
    const measure = async (name: string, minimum: number) => {
      const button = page.getByRole('button', { name, exact: true })
      const box = await button.boundingBox()
      assert.ok(box && box.width >= minimum && box.height >= minimum, `${name} is too small: ${JSON.stringify(box)}`)
      sizes[name] = { width: box.width, height: box.height }
      return button
    }
    for (const name of ['切换侧边栏', '返回', '前进', '向右拆分', '聊天设置']) await measure(name, 32)
    for (const name of ['附加文件', '开始听写', '发送']) await measure(name, 36)
    for (const item of ['workspaces', 'tasks', 'account']) {
      const button = page.locator(`[data-app-rail-item="${item}"]`)
      const box = await button.boundingBox()
      assert.ok(box && box.width === 36 && box.height === 36)
      sizes[`rail:${item}`] = { width: box.width, height: box.height }
    }
    record.sizes = sizes
    const chatSettings = page.getByRole('button', { name: '聊天设置', exact: true })
    await chatSettings.hover()
    await expect(page.getByRole('tooltip', { name: '聊天设置', exact: true })).toBeVisible()
    record.chineseTooltip = true
    await chatSettings.click({ position: { x: 2, y: 2 } })
    await expect(page.getByRole('menuitemradio').first()).toBeVisible()
    record.headerEdgeClick = true
    await page.keyboard.press('Escape')
    const editor = page.locator('[data-native-chat-root] [contenteditable="true"]').first()
    await editor.fill('请回复一句测试文字。')
    const sentAt = Date.now()
    await page.getByRole('button', { name: '发送', exact: true }).click({ position: { x: 2, y: 18 } })
    await expect(page.getByText('Stub reply.', { exact: true }).first()).toBeVisible({ timeout: 30_000 })
    record.stubFirstReplyMs = Date.now() - sentAt
    record.sendEdgeClick = true
    await page.mouse.move(600, 300)
    await page.screenshot({ path: path.join(evidence, 'ui/light-wide-chat.png'), animations: 'disabled' })
    await editor.fill('slow synthetic test')
    await page.getByRole('button', { name: '发送', exact: true }).click()
    const stop = page.getByRole('button', { name: '停止代理', exact: true })
    await expect(stop).toBeVisible({ timeout: 10_000 })
    await measure('停止代理', 36)
    await page.mouse.move(600, 300)
    await stop.hover()
    await expect(page.getByRole('tooltip', { name: '停止代理', exact: true })).toBeVisible()
    await stop.click({ position: { x: 2, y: 18 } })
    await expect(stop).toHaveCount(0, { timeout: 10_000 })
    record.stopEdgeClick = true
    await page.evaluate(() => window.api.settings.set({ theme: 'dark' }))
    await page.reload({ timeout: 20_000 })
    await expect(page.locator('html')).toHaveClass(/dark/)
    await expect(page.locator('[data-native-chat-root]')).toBeVisible({ timeout: 20_000 })
    record.darkTheme = true
    await page.setViewportSize({ width: 900, height: 640 })
    await page.getByRole('button', { name: '切换右侧边栏', exact: true }).click()
    const split = page.getByRole('button', { name: '向右拆分', exact: true })
    await split.click({ position: { x: 2, y: 2 } })
    await expect(page.getByText('新建 Claude 智能体', { exact: true })).toBeVisible()
    record.splitEdgeClick = true
    const more = page.getByRole('button', { name: '更多聊天控件', exact: true }).first()
    await expect(more).toBeVisible()
    const moreBox = await more.boundingBox()
    assert.ok(moreBox && moreBox.width >= 36 && moreBox.height >= 36)
    sizes['更多聊天控件'] = { width: moreBox.width, height: moreBox.height }
    record.narrowChatWidth = (await page.locator('[data-native-chat-root]').boundingBox())?.width
    await page.mouse.move(600, 300)
    await more.hover()
    await expect(page.getByRole('tooltip', { name: '更多聊天控件', exact: true })).toBeVisible()
    await more.click({ position: { x: 2, y: 2 } })
    await expect(more).toHaveAttribute('aria-expanded', 'true')
    record.composerOverflowEdgeClick = true
    await page.screenshot({ path: path.join(evidence, 'ui/dark-narrow-controls.png'), animations: 'disabled' })
    await page.keyboard.press('Escape')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    record.reducedMotion = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
    await page.setViewportSize({ width: 900, height: 400 })
    const railMore = page.locator('[data-app-rail-item="more"]')
    await railMore.focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(railMore).toBeFocused()
    record.keyboardFocus = await railMore.evaluate(button => ({ visible: button.matches(':focus-visible'), shadow: getComputedStyle(button).boxShadow }))
    assert.equal((record.keyboardFocus as { visible: boolean }).visible, true)
    await railMore.click({ position: { x: 2, y: 2 } })
    await expect(page.getByRole('menu')).toBeVisible()
    record.railOverflowEdgeClick = true
    record.railWithinShortWindow = await page.locator('[data-app-rail-item]').evaluateAll(buttons => buttons.every(button => { const r=button.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight }))
    assert.equal(record.railWithinShortWindow, true)
    await page.screenshot({ path: path.join(evidence, 'ui/dark-short-rail.png'), animations: 'disabled' })
    record.dom = await page.locator('body').innerText()
    record.buttons = await page.getByRole('button').evaluateAll(buttons => buttons.map(button => ({ label: button.getAttribute('aria-label'), text: button.textContent, rail: button.getAttribute('data-app-rail-item'), box: button.getBoundingClientRect().toJSON() })))
    await page.screenshot({ path: '/private/tmp/dravion-response-ui-probe.png', animations: 'disabled' })
    assert.deepEqual(errors, [])
    record.pageErrors = errors
  } catch (error) {
    record.failure = String(error)
    if (page) {
      record.dom = await page.locator('body').innerText().catch(() => '')
      await page.screenshot({ path: '/private/tmp/dravion-response-ui-failure.png', animations: 'disabled' }).catch(() => {})
    }
    throw error
  } finally {
    if (app) await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: userDataDir })
    record.processExited = processHandle ? processHandle.exitCode !== null || processHandle.signalCode !== null : true
    rmSync(temporary, { recursive: true, force: true })
    record.profileRemoved = true
    writeFileSync('/private/tmp/dravion-response-ui-smoke.json', JSON.stringify(record, null, 2) + '\n')
  }
  assert.equal(record.processExited, true)
  console.log(JSON.stringify(record, null, 2))
}
const keepAlive = setInterval(() => {}, 1_000)
main().catch((error) => { console.error(error); process.exitCode = 1 }).finally(() => clearInterval(keepAlive))
