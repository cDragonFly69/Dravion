import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  _electron,
  expect,
  type ElectronApplication,
  type Locator,
  type Page
} from '@stablyai/playwright-test'
import {
  getElectronIsolatedKeychainArgs,
  getTavroElectronLaunchArgs
} from '../../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args.ts'
import { closeElectronAppForE2E } from '../../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown.ts'
import {
  createStructuredAgentSessionOperationId,
  structuredAgentSessionCreateFingerprint
} from '../../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation.ts'
import { createPickerElectronFixture } from '../../2026-11-28-model-picker-repair/picker-electron-fixture.ts'
import { createOwnedProcessTracker } from '../../2026-11-28-code-themes-conversations/code-theme-processes.ts'
import { createCodeThemeRuntime } from '../../2026-11-28-code-themes-conversations/code-theme-runtime.ts'

const [build, destination, mode = 'fixed'] = process.argv.slice(2)
const compiled = build === 'out'
assert.ok(
  (build?.endsWith('.app') || compiled) && destination && ['baseline', 'fixed'].includes(mode),
  'Use verify-links.mts <signed Tavro.app | out> <evidence directory> <baseline|fixed>'
)
const evidence = path.resolve(destination)
mkdirSync(evidence, { recursive: true })
const executable = compiled
  ? String(createRequire(import.meta.url)('electron'))
  : path.resolve(build, 'Contents/MacOS/Tavro')
assert.ok(existsSync(executable))
const tmp = mkdtempSync('/private/tmp/dravion-code-theme-')
const profile = path.join(tmp, 'profile')
const tracker = createOwnedProcessTracker(tmp)
const reportPath = path.join(tmp, 'picker-fixture-project', 'reports', 'link-check.md')
const fileText = '第七行可以核对本地工作区打开的报告。'
const label = '9000 入口'
const fileLabel = '本次验证报告'
const longLabel = '历史构建明细'
const pageTitle = '本机链接测试页'
const pageBody = '这个页面由本轮验收的本机服务返回。'
const requests: { method?: string; target?: string }[] = []
const server = createServer((req, res) => {
  requests.push({ method: req.method, target: req.url })
  if (req.url !== '/workspace/status?view=details&source=chat') {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
  res.end(
    '<!doctype html><html lang="zh"><meta charset="utf-8"><link rel="icon" href="data:,"><title>' +
      pageTitle +
      '</title><main id="section-2"><h1>' +
      pageTitle +
      '</h1><p>' +
      pageBody +
      '</p></main></html>'
  )
})
const record: Record<string, unknown> = {
  mode,
  passed: false,
  viewport: { width: 1440, height: 960 },
  requests
}
let app: ElectronApplication | undefined
let page: Page | undefined
let failure: unknown
let diagnostic: Locator | undefined
const hold = setInterval(() => {}, 1000)

function digest(file: string): string {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

async function compiledIdentity(renderer: Page) {
  const session = await renderer.context().newCDPSession(renderer)
  const manifest = JSON.parse(readFileSync('out/renderer/.vite/manifest.json', 'utf8')) as Record<
    string,
    { file: string; name?: string }
  >
  const asset = Object.values(manifest).find(
    (entry) => entry.name === 'bot-item-open' && entry.file.endsWith('.js')
  )
  assert.ok(asset, 'Compiled chat renderer chunk is missing')
  const chatChunk = 'out/renderer/' + asset.file
  let scriptId: string | undefined
  try {
    session.on('Debugger.scriptParsed', (script) => {
      if (script.url.startsWith('file:') && fileURLToPath(script.url) === path.resolve(chatChunk)) {
        scriptId = script.scriptId
      }
    })
    await session.send('Debugger.enable')
    assert.ok(scriptId, 'The running renderer did not load ' + chatChunk)
    const loaded = await session.send('Debugger.getScriptSource', { scriptId })
    assert.ok(loaded.scriptSource.includes('native-chat-link-destination'))
    assert.equal(createHash('sha256').update(loaded.scriptSource).digest('hex'), digest(chatChunk))
  } finally {
    await session.detach()
  }
  const files = [
    'out/main/index.js',
    'out/preload/index.js',
    'out/renderer/index.html',
    'out/renderer/.vite/manifest.json',
    chatChunk
  ]
  return {
    kind: 'compiled-repository',
    files: Object.fromEntries(files.map((file) => [file, digest(file)]))
  }
}

function seedFixture(url: string, longUrl: string) {
  const alias = path.join(tmp, 'Fixture.app')
  mkdirSync(path.join(alias, 'Contents/MacOS'), { recursive: true })
  symlinkSync(executable, path.join(alias, 'Contents/MacOS/Dravion'))
  const fixture = createPickerElectronFixture(process.cwd(), alias, tmp)
  const old = path.join(profile, 'orca-data.json')
  const state = JSON.parse(readFileSync(old, 'utf8'))
  Object.assign(state.settings, {
    theme: 'light',
    nativeChatLinkPreviews: true,
    openLinksInApp: true,
    terminalLinkClickBehavior: 'actions',
    nativeChatProviders: { ...state.settings.nativeChatProviders, codex: true }
  })
  state.chatUiLaunchTipAudience = { version: 1, membership: 'excluded', basis: 'new-profile' }
  for (const [agent, values] of Object.entries(state.settings.agentDefaultEnv)) {
    state.settings.agentDefaultEnv[agent] = Object.fromEntries(
      Object.entries(values as Record<string, string>).map(([key, value]) => [
        key.replace(/^ORCA_/, 'TAVRO_'),
        value
      ])
    )
    const bin = path.join(tmp, 'bin', agent)
    writeFileSync(bin, readFileSync(bin, 'utf8').replaceAll('ORCA_', 'TAVRO_'), { mode: 0o700 })
  }
  writeFileSync(path.join(profile, 'tavro-data.json'), JSON.stringify(state))
  rmSync(old)
  const markdown =
    '网页和报告都可以直接打开。\n\n[' +
    label +
    '](' +
    url +
    ') · [' +
    fileLabel +
    '](./reports/link-check.md#L7) · [' +
    longLabel +
    '](' +
    longUrl +
    ')'
  const cli = path.join(tmp, 'codex-scripted-cli.mjs')
  const source = readFileSync(cli, 'utf8')
  const from = source.indexOf("  delta('Guest codex ')")
  const to = source.indexOf('\n}\n\ncreateInterface(', from)
  assert.ok(from > 0 && to > from)
  const reply =
    '  const markdown = ' +
    JSON.stringify(markdown) +
    "\n  delta(markdown)\n  notify('item/completed', {turnId,item:{type:'agentMessage',id:'wsl-reply',text:markdown}})\n  endTurn('completed')"
  writeFileSync(cli, source.slice(0, from) + reply + source.slice(to))
  return fixture
}

try {
  await new Promise<void>((resolve, reject) =>
    server.once('error', reject).listen(0, '127.0.0.1', resolve)
  )
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const url =
    'http://127.0.0.1:' + address.port + '/workspace/status?view=details&source=chat#section-2'
  const longUrl =
    'http://127.0.0.1:' +
    address.port +
    '/workspaces/archive/revisions/' +
    '0123456789abcdef'.repeat(12) +
    '/reports/link-check?view=full&origin=chat#appendix'
  const fileLocation = reportPath + ':7'
  const fixture = seedFixture(url, longUrl)
  record.targets = { label, url, fileLabel, fileLocation, longLabel, longUrl }
  app = await _electron.launch({
    executablePath: executable,
    args: [
      ...(compiled
        ? getTavroElectronLaunchArgs(path.resolve('out/main/index.js'), false)
        : [...getElectronIsolatedKeychainArgs(), '-ApplePersistenceIgnoreState', 'YES']),
      '--user-data-dir=' + profile
    ],
    env: {
      ...fixture.env,
      TAVRO_USER_DATA_PATH: profile,
      TAVRO_AGENT_CACHE_DIR: path.join(profile, 'agent-cache'),
      TAVRO_BACKGROUND_LAUNCH: '1',
      TAVRO_E2E_HEADLESS: '1',
      NODE_ENV: 'development'
    },
    timeout: 45_000
  })
  const info = await app.evaluate(({ app, BrowserWindow }) => ({
    version: app.getVersion(),
    home: app.getPath('home'),
    hidden: BrowserWindow.getAllWindows().every((w) => !w.isVisible())
  }))
  assert.equal(info.home, fixture.isolation.isolatedHome)
  assert.equal(info.hidden, true)
  record.build = {
    version: info.version,
    ...(compiled
      ? { kind: 'compiled-repository' }
      : {
          kind: 'packaged-application',
          asarSha256: digest(path.resolve(build, 'Contents/Resources/app.asar'))
        }),
    isolatedHome: true,
    hidden: info.hidden
  }
  page = await app.firstWindow()
  page.setDefaultTimeout(9_000)
  await page.setViewportSize({ width: 1440, height: 960 })
  const runtime = await createCodeThemeRuntime(page, tmp, evidence)
  mkdirSync(path.dirname(reportPath))
  writeFileSync(
    reportPath,
    [
      '# 链接测试报告',
      '',
      '这是临时工作区里的测试材料。',
      '',
      '## 打开位置',
      '',
      fileText,
      ''
    ].join('\n')
  )
  const sessionId = randomUUID()
  const worktree = runtime.workspace
  const created = await runtime.rpc<{ ok: boolean }>('agentSession.create', {
    worktree,
    agent: 'codex',
    envelope: {
      sessionId,
      expectedRuntimeFence: null,
      clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
      payloadFingerprint: structuredAgentSessionCreateFingerprint({
        sessionId,
        worktree,
        agent: 'codex'
      })
    }
  })
  assert.equal(created.ok, true)
  await expect
    .poll(async () => (await runtime.tabs()).some((t) => t.sessionId === sessionId))
    .toBe(true)
  const tab = (await runtime.tabs()).find((t) => t.sessionId === sessionId)!
  await runtime.activate(tab)
  const pane = runtime.pane(tab)
  diagnostic = pane
  await runtime.editor(tab).fill('给我本机服务和这次报告的链接。')
  await pane.getByRole('button', { name: '发送', exact: true }).click()
  const webLink = pane.getByRole('link', { name: label, exact: true })
  const fileLink = pane.getByRole('link', { name: fileLabel, exact: true })
  const longLink = pane.getByRole('link', { name: longLabel, exact: true })
  await expect(webLink).toBeVisible({ timeout: 20_000 })
  await expect(fileLink).toBeVisible()
  await expect(webLink).toHaveAttribute('href', url)
  await expect(longLink).toHaveAttribute('href', longUrl)
  await expect.poll(async () => (await runtime.history(sessionId)).working).toBe(false)
  if (compiled) Object.assign(record.build as object, await compiledIdentity(page))
  record.anchors = {
    web: await webLink.getAttribute('href'),
    file: await fileLink.getAttribute('href'),
    long: await longLink.getAttribute('href')
  }
  const tip = page.locator('[data-slot="native-chat-link-destination"]').first()
  const shot = async (name: string) => {
    const paneBounds = await pane.boundingBox()
    const linkBounds = await webLink.boundingBox()
    assert.ok(paneBounds && linkBounds)
    const viewport = page!.viewportSize()
    assert.ok(viewport)
    const left = Math.max(0, Math.floor(paneBounds.x - 20))
    const top = Math.max(0, Math.floor(linkBounds.y - 115))
    const right = Math.min(viewport.width, Math.ceil(linkBounds.x + 770))
    const bottom = Math.min(viewport.height, Math.ceil(linkBounds.y + 90))
    await page!.screenshot({
      path: path.join(evidence, name + '.png'),
      animations: 'disabled',
      clip: { x: left, y: top, width: right - left, height: bottom - top }
    })
  }
  const reveal = async (link: Locator, destination: string, name: string, minLines = 1) => {
    await link.hover()
    if (mode === 'baseline') {
      const shown = await tip.waitFor({ state: 'visible', timeout: 1300 }).then(
        () => true,
        () => false
      )
      assert.equal(shown, false)
      const anchorTitle = await link.getAttribute('title')
      const visibleHoverText = await page!
        .locator('[data-slot="hover-card-content"]:visible,[data-slot="tooltip-content"]:visible')
        .allInnerTexts()
      assert.notEqual(anchorTitle?.trim(), destination)
      assert.ok(visibleHoverText.every((label) => !label.includes(destination)))
      record[name] = {
        visibleDestination: false,
        anchorTitle,
        visibleHoverText
      }
    } else {
      await expect(tip).toBeVisible()
      await expect(tip).toHaveText(destination)
      const shown = await tip.evaluate((node) => {
        const bubble =
          node.closest(
            '[data-slot="tooltip-content"],[data-slot="hover-card-content"],[role="tooltip"]'
          ) ?? node
        const copy = bubble.cloneNode(true) as HTMLElement
        for (const twin of copy.querySelectorAll('[role="tooltip"],.sr-only,[aria-hidden="true"]'))
          twin.remove()
        const range = document.createRange()
        range.selectNodeContents(node)
        const boxes = Array.from(range.getClientRects()).filter((b) => b.width > 0 && b.height > 0)
        const bounds = bubble.getBoundingClientRect()
        return {
          text: copy.textContent?.trim(),
          insideViewport:
            boxes.length > 0 &&
            boxes.every(
              (b) =>
                b.left >= 0 &&
                b.top >= 0 &&
                b.right <= innerWidth + 1 &&
                b.bottom <= innerHeight + 1
            ),
          insideBubble: boxes.every(
            (box) =>
              box.left >= bounds.left - 1 &&
              box.right <= bounds.right + 1 &&
              box.top >= bounds.top - 1 &&
              box.bottom <= bounds.bottom + 1
          ),
          lines: new Set(boxes.map((box) => Math.round(box.top))).size
        }
      })
      assert.equal(shown.text, destination)
      assert.equal(shown.insideViewport, true)
      assert.equal(shown.insideBubble, true)
      assert.ok(shown.lines >= minLines)
      record[name] = shown
    }
    if (mode === 'fixed' || name === '01-web-hover') await shot(name)
    await page!.mouse.move(5, 5)
    await expect(tip).toBeHidden()
  }
  await reveal(webLink, url, '01-web-hover')
  await reveal(fileLink, fileLocation, '02-file-hover')
  await reveal(longLink, longUrl, '03-long-hover', 3)
  if (mode === 'fixed') {
    record.pointerLeaveDismissed = { web: true, file: true, long: true }
    await fileLink.focus()
    await page.keyboard.press('Shift+Tab')
    await expect(webLink).toBeFocused()
    await expect(tip).toHaveText(url)
    await expect(tip).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(tip).toBeHidden()
    await page.keyboard.press('Tab')
    await expect(fileLink).toBeFocused()
    await expect(tip).toHaveText(fileLocation)
    await expect(tip).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(tip).toBeHidden()
    await page.keyboard.press('Tab')
    await expect(longLink).toBeFocused()
    await expect(tip).toHaveText(longUrl)
    await expect(tip).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(tip).toBeHidden()
    record.keyboard = { webFocus: true, fileFocus: true, longFocus: true, escapedOnAll: true }
  }
  assert.deepEqual(requests, [])
  record.requestsBeforeClick = requests.length
  await webLink.click()
  const menu = page.locator('[data-link-action-popover]')
  diagnostic = menu
  await expect(menu.locator('[data-terminal-link-destination]')).toHaveText(url)
  assert.deepEqual(requests, [])
  record.requestsBeforeOpenAction = requests.length
  await menu.getByRole('button', { name: /Tavro.*浏览器|Tavro Browser/i }).click()
  const readPage = async () =>
    app!.evaluate(async ({ webContents }, target) => {
      const guest = webContents.getAllWebContents().find((w) => w.getURL() === target)
      return guest
        ? guest.executeJavaScript(
            '({url:location.href,title:document.title,text:document.querySelector("main p")?.textContent})'
          )
        : null
    }, url)
  await expect
    .poll(readPage, { timeout: 16_000 })
    .toEqual({ url, title: pageTitle, text: pageBody })
  assert.ok(
    requests.some(
      (r) => r.method === 'GET' && r.target === '/workspace/status?view=details&source=chat'
    )
  )
  record.openedWeb = await readPage()
  if (mode === 'fixed') {
    const image = await app.evaluate(async ({ webContents }, target) => {
      const guest = webContents.getAllWebContents().find((w) => w.getURL() === target)
      return guest && (await guest.capturePage()).toPNG().toString('base64')
    }, url)
    assert.ok(image)
    writeFileSync(path.join(evidence, '04-opened-web.png'), Buffer.from(image, 'base64'))
  }
  await runtime.activate(tab)
  await fileLink.click()
  await expect(menu.locator('[data-terminal-link-destination]')).toHaveText(reportPath)
  await menu.getByRole('button', { name: /打开文件|Open file/i }).click()
  diagnostic = page.locator('body')
  const openFile = async () => {
    const tabs = await runtime.rpc<{
      snapshots: { tabs: { type: string; filePath?: string; isActive?: boolean }[] }[]
    }>('session.tabs.listAll', {})
    return tabs.snapshots
      .flatMap((s) => s.tabs)
      .find((t) => (t.type === 'file' || t.type === 'markdown') && t.filePath === reportPath)
  }
  await expect.poll(openFile, { timeout: 14_000 }).toBeDefined()
  const editor = page.locator('.monaco-editor:visible').filter({ hasText: fileText })
  const renderedText = editor.getByText(fileText, { exact: true }).first()
  await expect(renderedText).toBeVisible({ timeout: 12_000 })
  const activeLine = editor.locator('.line-numbers.active-line-number')
  await expect(activeLine).toHaveText('7')
  record.openedFile = {
    filePath: (await openFile())?.filePath,
    activeLine: 7,
    visibleText: fileText
  }
  if (mode === 'fixed') {
    await page.screenshot({
      path: path.join(evidence, '05-opened-file.png'),
      animations: 'disabled',
      clip: { x: 345, y: 48, width: 1030, height: 490 }
    })
  }
  assert.equal(
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((w) => !w.isVisible())
    ),
    true
  )
  record.passed = true
} catch (error) {
  failure = error
  record.error = String(error)
  if (diagnostic)
    record.diagnostic = await diagnostic.ariaSnapshot({ timeout: 1800 }).catch(() => null)
} finally {
  const errors: string[] = []
  if (app)
    await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile }).catch((e) =>
      errors.push(String(e))
    )
  if (server.listening)
    await new Promise<void>((resolve) => {
      server.close(() => resolve())
      server.closeAllConnections()
    })
  const cleanup = await tracker.cleanup(profile).catch((e) => {
    errors.push(String(e))
    return null
  })
  rmSync(tmp, { force: true, recursive: true })
  record.cleanup = {
    survivors: cleanup?.remaining.length,
    serverClosed: !server.listening,
    temporaryRemoved: !existsSync(tmp),
    errors
  }
  if (errors.length) {
    record.passed = false
    failure ??= new Error(errors.join('\n'))
  }
  writeFileSync(path.join(evidence, 'result.json'), JSON.stringify(record, null, 2) + '\n')
  clearInterval(hold)
}
if (failure) throw failure
console.log(JSON.stringify({ mode, passed: true, requests, cleanup: record.cleanup }))
