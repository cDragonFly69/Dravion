import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'
import {
  _electron,
  expect,
  type ElectronApplication,
  type Locator,
  type Page
} from '@stablyai/playwright-test'
import { structuredAgentSessionCreateParams } from '../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-create'
import { structuredAgentSessionStatusPaneKey } from '../../../../src/shared/agent-session/view/structured-agent-session-tab'
import { getElectronIsolatedKeychainArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import { createPickerElectronFixture } from '../2026-11-28-model-picker-repair/picker-electron-fixture'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes'

const root = process.cwd()
const executable = process.argv[2]
const evidence = import.meta.dirname
const temporary = mkdtempSync('/private/tmp/dravion-code-theme-sidebar-agent-')
const fixtureBundle = executable ? path.join(temporary, 'Fixture Preparation.app') : root
if (executable) {
  mkdirSync(path.join(fixtureBundle, 'Contents/MacOS'), { recursive: true })
  symlinkSync(executable, path.join(fixtureBundle, 'Contents/MacOS/Dravion'))
}
const fixture = createPickerElectronFixture(root, fixtureBundle, temporary)
const tracker = createOwnedProcessTracker(temporary)
const viewport = { width: 1280, height: 800 }
const keepAlive = setInterval(() => {}, 1000)
const statePath = path.join(fixture.profile, 'orca-data.json')
const seed = JSON.parse(readFileSync(statePath, 'utf8'))
for (const [agent, env] of Object.entries(seed.settings.agentDefaultEnv)) {
  seed.settings.agentDefaultEnv[agent] = Object.fromEntries(
    Object.entries(env as Record<string, string>).map(([key, value]) => [
      key.replace(/^ORCA_/, 'TAVRO_'),
      value
    ])
  )
  const command = path.join(temporary, 'bin', agent)
  writeFileSync(command, readFileSync(command, 'utf8').replaceAll('ORCA_', 'TAVRO_'), {
    mode: 0o700
  })
}
seed.settings.theme = 'system'
seed.settings.skipDeleteChatConfirm = false
writeFileSync(path.join(fixture.profile, 'tavro-data.json'), JSON.stringify(seed))
rmSync(statePath)

async function rpc<T>(page: Page, method: string, params?: unknown): Promise<T> {
  const response = await page.evaluate(
    ({ method, params }) => window.api.runtime.call({ method, params }),
    { method, params }
  )
  assert.ok(response.ok, method + ' ' + JSON.stringify(response))
  return response.result as T
}

function rule(header: Locator) {
  return header.evaluate((element) => {
    const after = getComputedStyle(element, '::after')
    const rect = element.getBoundingClientRect()
    return {
      color: after.backgroundColor,
      height: after.height,
      width: after.width,
      top: rect.top,
      rowHeight: rect.height
    }
  })
}

let app: ElectronApplication | undefined
let page: Page | undefined
let proof: Record<string, unknown> | undefined
try {
  app = await _electron.launch({
    ...(executable ? { executablePath: executable } : {}),
    args: [
      ...getElectronIsolatedKeychainArgs(),
      ...(executable ? [] : [fixture.application]),
      '-ApplePersistenceIgnoreState',
      'YES',
      '--disable-background-networking',
      '--proxy-server=127.0.0.1:9',
      '--proxy-bypass-list=localhost;127.0.0.1;[::1]',
      '--user-data-dir=' + fixture.profile
    ],
    env: {
      ...fixture.env,
      TAVRO_USER_DATA_PATH: fixture.profile,
      TAVRO_AGENT_CACHE_DIR: path.join(fixture.profile, 'agent-cache'),
      TAVRO_BACKGROUND_LAUNCH: '1',
      TAVRO_E2E_HEADLESS: '1',
      HTTP_PROXY: 'http://127.0.0.1:9',
      HTTPS_PROXY: 'http://127.0.0.1:9',
      NO_PROXY: 'localhost,127.0.0.1,::1',
      NODE_USE_ENV_PROXY: '1',
      NODE_ENV: 'development'
    },
    timeout: 45000
  })
  page = await app.firstWindow()
  const identity = await app.evaluate(({ app, BrowserWindow }) => ({
    profile: app.getPath('userData'),
    home: app.getPath('home'),
    version: app.getVersion(),
    packaged: app.isPackaged,
    hidden: BrowserWindow.getAllWindows().every((window) => !window.isVisible())
  }))
  assert.equal(identity.hidden, true)
  assert.equal(realpathSync(identity.profile), fixture.profile)
  assert.equal(realpathSync(identity.home), fixture.isolation.isolatedHome)
  page.setDefaultTimeout(12000)
  await page.setViewportSize(viewport)
  await page.waitForFunction(() => !!window.api?.runtime)
  const project = path.join(temporary, 'Dravion')
  mkdirSync(project)
  execFileSync('git', ['init', '--quiet', '-b', 'main', project], { env: fixture.env })
  execFileSync(
    'git',
    [
      '-C',
      project,
      '-c',
      'user.email=fixture@example.invalid',
      '-c',
      'user.name=Fixture',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'core.hooksPath=/dev/null',
      'commit',
      '--allow-empty',
      '--quiet',
      '-m',
      'Fixture'
    ],
    { env: fixture.env }
  )
  await rpc(page, 'repo.add', { path: project, kind: 'git' })
  const { worktrees } = await rpc<{ worktrees: { id: string; path: string; repoId: string }[] }>(
    page,
    'worktree.list',
    {}
  )
  const worktree = worktrees.find((item) => item.path === project)
  assert.ok(worktree)
  const header = page.locator('[data-repo-header-id]').filter({ hasText: 'Dravion' }).first()
  await expect(header).toBeVisible({ timeout: 15000 })
  if ((await header.getAttribute('aria-expanded')) === 'false') await header.click()
  const sessions = [randomUUID(), randomUUID()]
  const prompts = ['整理项目笔记', '复核侧栏布局']
  for (const [index, sessionId] of sessions.entries()) {
    const result = await rpc<{ ok: boolean }>(
      page,
      'agentSession.create',
      structuredAgentSessionCreateParams({
        randomUuid: randomUUID,
        sessionId,
        worktree: worktree.id,
        agent: 'codex',
        firstMessage: {
          clientMessageId: randomUUID(),
          body: { kind: 'message', role: 'user', blocks: [{ type: 'text', text: prompts[index] }] }
        }
      })
    )
    assert.ok(result.ok, JSON.stringify(result))
  }
  const rows = sessions.map((id) =>
    page!
      .locator('[data-workspace-agent-row="' + structuredAgentSessionStatusPaneKey(id) + '"]')
      .first()
  )
  const expandAgents = page.getByRole('button', { name: /^展开全部/ })
  await expect(expandAgents).toBeVisible({ timeout: 20000 })
  await expandAgents.click()
  for (const row of rows) await expect(row).toBeVisible({ timeout: 20000 })
  await rows[0].click()
  const bounds = await header.boundingBox()
  assert.ok(bounds)
  const sidebarClip = {
    x: Math.max(0, Math.floor(bounds.x) - 6),
    y: Math.max(0, Math.floor(bounds.y) - 8),
    width: Math.ceil(bounds.width) + 12,
    height: 158
  }
  const hoverProof = []
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme })
    await expect
      .poll(() => page!.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(theme === 'dark')
    await page.mouse.move(900, 570)
    const before = await rule(header)
    assert.equal(before.color, 'rgba(0, 0, 0, 0)')
    await page.screenshot({
      path: path.join(evidence, 'folder-idle-' + theme + '.png'),
      clip: sidebarClip
    })
    await header.hover()
    const hovered = await rule(header)
    assert.notEqual(hovered.color, before.color)
    assert.equal(hovered.height, '1px')
    assert.equal(hovered.top, before.top)
    assert.equal(hovered.rowHeight, before.rowHeight)
    await page.screenshot({
      path: path.join(evidence, 'folder-hover-' + theme + '.png'),
      clip: sidebarClip
    })
    const action = header.locator('button:visible').last()
    await action.hover()
    assert.equal((await rule(header)).color, hovered.color)
    await rows[0].hover()
    assert.deepEqual(await rule(header), before)
    hoverProof.push({ theme, before, hovered, actionHover: true, clearedOnAgent: true })
  }
  await header.click()
  await expect(header).toHaveAttribute('aria-expanded', 'false')
  assert.notEqual((await rule(header)).color, 'rgba(0, 0, 0, 0)')
  await header.click()
  await page.emulateMedia({ colorScheme: 'light' })
  const tabs = async () => {
    const inventory = await rpc<{
      snapshots: { worktree: string; tabs: { type: string; sessionId?: string }[] }[]
    }>(page!, 'session.tabs.listAll')
    return inventory.snapshots
      .filter((snapshot) => snapshot.worktree === worktree.id)
      .flatMap((snapshot) => snapshot.tabs)
      .filter((tab) => tab.type === 'agent-session')
      .map((tab) => tab.sessionId)
  }
  const openDelete = async () => {
    await rows[1].click({ button: 'right' })
    const item = page!.getByRole('menuitem', { name: '删除智能体', exact: true })
    await expect(item).toBeEnabled()
    await item.hover()
    return item
  }
  const item = await openDelete()
  await page.getByRole('menu').screenshot({ path: path.join(evidence, 'delete-menu.png') })
  await item.click()
  const dialog = page
    .getByRole('alertdialog')
    .or(page.getByRole('dialog'))
    .filter({ hasText: '要删除此聊天吗' })
  await expect(dialog).toBeVisible()
  await dialog.screenshot({ path: path.join(evidence, 'delete-confirm.png') })
  await dialog.getByRole('button', { name: '取消', exact: true }).click()
  for (const row of rows) await expect(row).toBeVisible()
  assert.deepEqual(new Set(await tabs()), new Set(sessions))
  await (await openDelete()).click()
  await dialog.getByRole('button', { name: '删除', exact: true }).click()
  await expect(rows[1]).toHaveCount(0, { timeout: 15000 })
  await expect(rows[0]).toBeVisible()
  await expect.poll(tabs).toEqual([sessions[0]])
  await rows[0].click()
  const history = await rpc<{ ok: boolean; page: unknown }>(page, 'agentSession.history', {
    sessionId: sessions[0],
    direction: 'tail'
  })
  assert.ok(history.ok && JSON.stringify(history.page).includes(prompts[0]))
  const absent = await rpc<{ outcome: string; reason?: string }>(page, 'agentSession.delete', {
    sessionId: sessions[1]
  })
  assert.deepEqual(absent, { outcome: 'refused', reason: 'not-found' })
  await page.mouse.move(900, 570)
  await page.screenshot({ path: path.join(evidence, 'after-delete.png'), clip: sidebarClip })
  const group = await page.evaluate(
    (parentPath) => window.api.projectGroups.create({ name: '项目文件夹', parentPath }),
    temporary
  )
  await page.evaluate(
    ({ projectId, groupId }) => window.api.projectGroups.moveProject({ projectId, groupId }),
    { projectId: worktree.repoId, groupId: group.id }
  )
  const groupHeader = page.locator('[data-project-group-header-id="' + group.id + '"]')
  await expect(groupHeader).toBeVisible()
  const groupHover = []
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme })
    await expect
      .poll(() => page!.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(theme === 'dark')
    await page.mouse.move(900, 570)
    const before = await rule(groupHeader)
    assert.equal(before.color, 'rgba(0, 0, 0, 0)')
    await groupHeader.hover()
    const hovered = await rule(groupHeader)
    assert.notEqual(hovered.color, before.color)
    assert.equal(hovered.rowHeight, before.rowHeight)
    assert.equal(hovered.top, before.top)
    assert.equal(hovered.height, '1px')
    await groupHeader.screenshot({ path: path.join(evidence, 'group-hover-' + theme + '.png') })
    await header.hover()
    assert.deepEqual(await rule(groupHeader), before)
    groupHover.push({ theme, before, hovered, clearsOnNestedProject: true })
  }
  proof = {
    version: identity.version,
    packaged: identity.packaged,
    backgroundOnly: true,
    syntheticProfile: true,
    viewport,
    hover: hoverProof,
    groupHover,
    collapsedHover: true,
    cancelRetainedBoth: true,
    confirmedDeletedClickedChat: true,
    survivorHistory: prompts[0],
    deletedChatLookup: absent.reason
  }
} catch (error) {
  if (page && !page.isClosed())
    console.error((await page.locator('body').innerText()).slice(0, 1600))
  throw error
} finally {
  try {
    if (app) await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: fixture.profile })
    const cleanup = await tracker.cleanup(fixture.profile)
    if (proof) {
      proof.remainingTestProcesses = cleanup.remaining.length
      writeFileSync(path.join(evidence, 'desktop.json'), JSON.stringify(proof, null, 2) + '\n')
      console.log(JSON.stringify(proof))
    }
  } finally {
    clearInterval(keepAlive)
    rmSync(temporary, { recursive: true, force: true })
  }
}
