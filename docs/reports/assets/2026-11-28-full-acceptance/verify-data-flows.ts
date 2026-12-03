import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import {
  contentSHA256,
  renderKnowledgeCard,
  type KnowledgeCard
} from '../../../../src/main/dravion-tools/knowledge/knowledge-card'
import { getE2ECompletedOnboardingProfile } from '../../../../tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import {
  createElectronHomeIsolation,
  assertElectronResolvedIsolatedHome
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { getOrcaElectronLaunchArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import {
  structuredAgentSessionCreateFingerprint,
  createStructuredAgentSessionOperationId
} from '../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation'

const root = process.cwd()
const evidence = path.join(
  root,
  'docs/reports/assets/2026-11-28-full-acceptance',
  process.env.DRAVION_ACCEPTANCE_RUN ?? 'data-flows'
)
const appRoot = path.resolve(process.argv[2] ?? '.dravion/full-acceptance/app')
const live = process.argv.includes('--live')
const extended = process.argv.includes('--extended')
assert.ok(!(live && extended), 'Run synthetic extended checks separately from live providers')
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')
const temp = mkdtempSync('/private/tmp/dravion-acceptance-')
const userDataDir = path.join(temp, 'profile')
mkdirSync(userDataDir)
mkdirSync(evidence, { recursive: true })
const profile = getE2ECompletedOnboardingProfile()
writeFileSync(
  path.join(userDataDir, 'orca-data.json'),
  JSON.stringify({ ...profile, settings: { ...profile.settings, uiLanguage: 'zh' } })
)
const isolation = createElectronHomeIsolation({
  inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'en_US.UTF-8' },
  launchEnv: {},
  extraEnv: {},
  userDataDir
})
const ccs = path.join(homedir(), '.cc-switch/cc-switch.db')
const ccsHash = createHash('sha256').update(readFileSync(ccs)).digest('hex')
mkdirSync(path.join(isolation.isolatedHome, '.cc-switch'))
symlinkSync(ccs, path.join(isolation.isolatedHome, '.cc-switch/cc-switch.db'))
const record: any = { live, steps: [], pageErrors: [], realModelMessages: 0, realTranslations: 0 }
let app: any, page: any
let workspace: string
const server = createServer(async (req, res) => {
  if (req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'text/html' })
    res.end(
      `<title>Dravion acceptance</title><h1>Local browser acceptance</h1><input aria-label="Test value"><button onclick="document.querySelector('h1').textContent='Saved'">Save</button>`
    )
    return
  }
  let body = ''
  for await (const chunk of req) body += chunk
  if (JSON.parse(body).stream !== true) {
    res.writeHead(400)
    res.end('Expected a streaming translation request')
    return
  }
  record.loopbackRequests = (record.loopbackRequests ?? 0) + 1
  res.writeHead(200, { 'content-type': 'text/event-stream' })
  if (body.includes('取消测试')) {
    record.cancelRequests = (record.cancelRequests ?? 0) + 1
    if (record.cancelRequests === 1) {
      res.on('close', () => {
        record.cancelConnectionClosed = true
      })
      res.write(
        'data: {"choices":[{"index":0,"delta":{"content":"Partial"},"finish_reason":null}]}\n\n'
      )
      return
    }
  }
  res.end(
    'data: {"choices":[{"index":0,"delta":{"content":"Hello, world."},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n'
  )
})
function safeError(error: unknown) {
  return String(error instanceof Error ? error.message : error)
    .replace(/(?:sk-|Bearer\s+)[A-Za-z0-9._-]+/g, '[redacted]')
    .slice(0, 1400)
}
async function step(name: string, run: () => Promise<unknown>) {
  const started = performance.now()
  console.log(`[acceptance] ${name}: starting`)
  try {
    const details = await run()
    record.steps.push({
      name,
      status: 'passed',
      elapsedMs: Math.round(performance.now() - started),
      details
    })
    console.log(`[acceptance] ${name}: passed`)
  } catch (error) {
    record.steps.push({
      name,
      status: 'failed',
      elapsedMs: Math.round(performance.now() - started),
      error: safeError(error)
    })
    console.log(`[acceptance] ${name}: ${safeError(error)}`)
    if (page && !page.isClosed()) {
      const details = page
        .locator('details:not([open]) > summary')
        .filter({ hasText: /codex.*详情/i })
      if (await details.count()) await details.first().click()
      await page.screenshot({ path: path.join(evidence, `${name}-failure.png`) })
      writeFileSync(
        path.join(evidence, `${name}-aria.txt`),
        await page.locator('body').ariaSnapshot()
      )
    }
  } finally {
    writeFileSync(path.join(evidence, 'result.json'), JSON.stringify(record, null, 2))
  }
}
async function rpc(method: string, params: unknown = {}) {
  const result = await page.evaluate((args) => window.api.runtime.call(args), { method, params })
  assert.equal(result.ok, true, JSON.stringify(result.error))
  record.rpcMethods = [...new Set([...(record.rpcMethods ?? []), method])]
  return result.result
}
function assistantReply(history: any) {
  assert.equal(history.ok, true)
  return history.page.items
    .filter((item: any) => item.body.kind === 'message' && item.body.role === 'assistant')
    .flatMap((item: any) =>
      item.body.blocks.filter((block: any) => block.type === 'text').map((block: any) => block.text)
    )
    .join('')
    .trim()
}
async function main() {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const port = (server.address() as any).port
  app = await _electron.launch({
    args: getOrcaElectronLaunchArgs(path.join(appRoot, 'out/main/index.js'), false),
    env: {
      ...isolation.env,
      ORCA_BACKGROUND_LAUNCH: '1',
      ORCA_E2E_HEADLESS: '1',
      NODE_ENV: 'development'
    },
    timeout: 45_000
  })
  assertElectronResolvedIsolatedHome(
    await app.evaluate(({ app }) => app.getPath('home')),
    isolation
  )
  page = await app.firstWindow()
  page.setDefaultTimeout(15_000)
  await page.setViewportSize({ width: 1440, height: 960 })
  page.on('pageerror', (error) => record.pageErrors.push(safeError(error)))
  await page.waitForFunction(() =>
    Boolean(window.api?.runtime && window.__store?.getState().workspaceSessionReady)
  )
  await step('project-folder', async () => {
    const project = path.join(temp, 'acceptance-project')
    mkdirSync(project)
    writeFileSync(path.join(project, 'README.md'), '# Acceptance fixture\n')
    await rpc('repo.add', { path: project, kind: 'folder' })
    const list = await rpc('worktree.list', {})
    workspace = list.worktrees.find((row) => row.path === project).id
    assert.ok(workspace)
    await page.reload()
    await page
      .locator('[data-worktree-id]')
      .filter({ hasText: 'acceptance-project' })
      .first()
      .click()
    return { ordinaryFolder: true }
  })
  await step('read-interfaces', async () => {
    const methods = [
      'settings.get',
      'settings.getAgentLaunch',
      'settings.getTerminalQuickCommands',
      'repo.list',
      'worktree.list',
      'folderWorkspace.list',
      'bots.list',
      'automation.list',
      'skills.listManagedInstalls',
      'ssh.listTargets',
      'agentSession.agents'
    ]
    const checks = []
    for (const method of methods) {
      await rpc(method)
      checks.push(method)
    }
    return checks
  })
  await step('knowledge-persistence', async () => {
    const result = await page.evaluate(async () => {
      const api = window.api.dravionTools!
      const saved = await api.knowledgeSave({
        id: 'acceptance-note',
        title: '验收笔记',
        body: '第一版正文',
        expectedRevision: 0
      })
      const revised = await api.knowledgeSave({
        id: saved.id,
        title: saved.title,
        body: '第二版正文',
        expectedRevision: saved.revision
      })
      let conflict = false
      try {
        await api.knowledgeSave({
          id: saved.id,
          title: saved.title,
          body: '不应覆盖',
          expectedRevision: saved.revision
        })
      } catch {
        conflict = true
      }
      const history = await api.knowledgeRevision(revised.id, revised.history[0].id)
      const found = await api.knowledgeSearch({ query: '验收笔记' })
      return { revised, conflict, found: found.cards.length, history }
    })
    assert.equal(result.conflict, true)
    assert.equal(result.found, 1)
    await page.reload()
    assert.equal(
      (await page.evaluate(() => window.api.dravionTools!.knowledgeRead('acceptance-note'))).body,
      '第二版正文'
    )
    return { revisions: result.revised.revision, conflictRejected: true, restartRead: true }
  })
  await step('network-settings-and-sampling', async () => {
    const result = await page.evaluate(async () => {
      const api = window.api.settings.managedNetwork!
      const before = await api.get()
      const saved = await api.save({
        revision: before.revision,
        settings: { ...before.settings, blockedHosts: ['acceptance.example.invalid'] }
      })
      const managed = await api.connections('managed')
      const system = await api.connections('computer')
      await api.save({ revision: saved.revision, settings: before.settings })
      return {
        saved: saved.settings.blockedHosts,
        managedScope: managed.scope,
        systemScope: system.scope,
        observedConnections: system.totalEntries
      }
    })
    assert.deepEqual(result.saved, ['acceptance.example.invalid'])
    assert.equal(result.systemScope, 'computer')
    return result
  })
  await step('translation-loopback-stream-cache', async () => {
    const result = await page.evaluate(
      async ({ port }) => {
        const api = window.api.nativeChatTranslation!
        const state = await api.saveProfile({
          name: 'Acceptance loopback',
          protocol: 'openai-compatible',
          baseUrl: `http://127.0.0.1:${port}/v1`,
          model: 'fixture',
          key: 'fixture-not-a-secret'
        })
        const id = state.profiles.find((profile) => profile.name === 'Acceptance loopback')!.id
        await api.selectSource({ kind: 'profile', id })
        await api.setFlag('outgoing', true)
        const progress: string[] = []
        const unsubscribe = api.onProgress(({ text }) => progress.push(text))
        try {
          const first = await api.outgoing({ id: crypto.randomUUID(), text: '你好，世界。' })
          const cached = await api.outgoing({ id: crypto.randomUUID(), text: '你好，世界。' })
          return { first, cached, progress }
        } finally {
          unsubscribe()
          await api.setFlag('outgoing', false)
        }
      },
      { port }
    )
    assert.equal(result.first.text, 'Hello, world.')
    assert.deepEqual(result.first, result.cached)
    assert.equal(record.loopbackRequests, 1)
    assert.ok(result.progress.length)
    return {
      requests: record.loopbackRequests,
      progressEvents: result.progress.length,
      cacheMatched: true,
      syntheticProvider: true
    }
  })
  if (extended) {
    await step('knowledge-import-and-source', async () => {
      const donorPath = path.join(temp, 'workspace.sqlite')
      const folder = path.join(temp, 'knowledge/local')
      mkdirSync(folder, { recursive: true })
      const time = '2026-11-28T00:00:00.000Z'
      const card: KnowledgeCard = {
        id: 'acceptance-import',
        type: 'note',
        title: '导入验收',
        body: 'Imported fixture body',
        revision: 1,
        tags: [],
        sources: ['source-fixture'],
        links: [],
        importance: 0.5,
        createdBy: 'user',
        createdAt: time,
        updatedAt: time,
        extra: []
      }
      const markdown = renderKnowledgeCard(card)
      writeFileSync(path.join(folder, 'card.md'), markdown)
      writeFileSync(path.join(folder, 'source.md'), 'Original fixture source')
      const donor = new DatabaseSync(donorPath)
      try {
        donor.exec(
          'PRAGMA user_version = 1; PRAGMA application_id = 1146246734; CREATE TABLE records (family TEXT, id TEXT, revision INTEGER, body TEXT)'
        )
        const insert = donor.prepare('INSERT INTO records VALUES (?, ?, 1, ?)')
        insert.run(
          'knowledge:card',
          '["local","acceptance-import"]',
          JSON.stringify({
            account: 'local',
            card,
            path: 'card.md',
            markdown,
            sha256: contentSHA256(markdown)
          })
        )
        insert.run(
          'knowledge:source',
          '["local","source-fixture"]',
          JSON.stringify({
            account: 'local',
            id: 'source-fixture',
            kind: 'note',
            author: 'user',
            origin: 'desktop:user',
            captured_at: time,
            content_path: 'source.md',
            sha256: contentSHA256('Original fixture source')
          })
        )
      } finally {
        donor.close()
      }
      const before = contentSHA256(readFileSync(donorPath))
      await app.evaluate(({ dialog }, donorPath) => {
        globalThis.__acceptanceOpenDialog = dialog.showOpenDialog
        dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [donorPath] })
      }, donorPath)
      try {
        const result = await page.evaluate(async () => {
          const api = window.api.dravionTools!
          return {
            first: await api.knowledgeImport(),
            duplicate: await api.knowledgeImport(),
            source: await api.knowledgeSource('acceptance-import', 'source-fixture')
          }
        })
        assert.deepEqual(result.first, { imported: 1, alreadyPresent: 0 })
        assert.deepEqual(result.duplicate, { imported: 0, alreadyPresent: 1 })
        assert.equal(result.source, 'Original fixture source')
        assert.equal(contentSHA256(readFileSync(donorPath)), before)
      } finally {
        await app.evaluate(({ dialog }) => {
          dialog.showOpenDialog = globalThis.__acceptanceOpenDialog
          delete globalThis.__acceptanceOpenDialog
        })
      }
      return {
        imported: true,
        duplicateIgnored: true,
        sourcePreserved: true,
        donorUnchanged: true,
        nativePicker: 'test-selected temporary SQLite file'
      }
    })
    await step('translation-cancel-and-retry', async () => {
      const result = await page.evaluate(async () => {
        const api = window.api.nativeChatTranslation!
        await api.setFlag('outgoing', true)
        const id = crypto.randomUUID()
        const progress = new Promise<void>((resolve) => {
          const unsubscribe = api.onProgress((event) => {
            if (event.id === id) {
              unsubscribe()
              resolve()
            }
          })
        })
        const pending = api.outgoing({ id, text: '取消测试' }).then(
          () => ({ error: '' }),
          (error) => ({ error: String(error) })
        )
        try {
          await progress
          await api.cancel(id)
          const cancelled = await pending
          const retried = await api.outgoing({ id: crypto.randomUUID(), text: '取消测试' })
          return { cancelled, retried }
        } finally {
          await api.setFlag('outgoing', false)
        }
      })
      assert.match(result.cancelled.error, /取消|abort|cancel/i)
      assert.equal(result.retried.state, 'translated')
      assert.equal(result.retried.text, 'Hello, world.')
      assert.equal(record.cancelRequests, 2)
      await expect.poll(() => record.cancelConnectionClosed).toBe(true)
      return {
        cancellationRejected: true,
        connectionClosed: true,
        partialNotCached: true,
        retryPassed: true
      }
    })
    await step('translation-incoming-journal', async () => {
      const stub = path.join(temp, 'structured-claude-stub.cjs')
      writeFileSync(
        stub,
        readFileSync(path.join(root, 'tests/e2e/fixtures/structured-claude-stub.cjs'))
      )
      const quote = (value: string) => `'${value.replaceAll("'", "'\\''")}'`
      const command = [process.execPath, stub, path.join(temp, 'stub.jsonl')].map(quote).join(' ')
      await page.evaluate(
        (command) =>
          window.api.settings.set({
            agentCmdOverrides: { claude: command },
            nativeChatAutoName: false
          }),
        command
      )
      const sessionId = randomUUID()
      const created = await rpc('agentSession.create', {
        worktree: workspace,
        agent: 'claude',
        envelope: {
          sessionId,
          expectedRuntimeFence: null,
          clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
          payloadFingerprint: structuredAgentSessionCreateFingerprint({
            sessionId,
            worktree: workspace,
            agent: 'claude'
          })
        }
      })
      assert.equal(created.ok, true)
      await page.getByText('Claude Chat', { exact: true }).last().click()
      const editor = page.locator('[data-native-chat-root] [contenteditable="true"]').last()
      await editor.fill('Fixture incoming translation')
      await editor.press('ControlOrMeta+Enter')
      let history: any
      await expect
        .poll(
          async () => {
            history = await rpc('agentSession.history', {
              sessionId,
              direction: 'tail',
              limit: 100
            })
            return history.page.latestTurn?.turn?.state === 'completed'
              ? assistantReply(history)
              : ''
          },
          { timeout: 30000 }
        )
        .toBe('Stub reply.')
      const item = history.page.items.find(
        (item) => item.body.kind === 'message' && item.body.role === 'assistant'
      )
      // Exercise the IPC once without the visible transcript also starting automatic translation.
      await page.evaluate(() => window.__store.getState().openSettingsPage())
      await expect(editor).not.toBeVisible()
      const requestsBefore = record.loopbackRequests
      const result = await page.evaluate(
        async ({ sessionId, itemId, revision }) => {
          const api = window.api.nativeChatTranslation!
          await api.setFlag('incoming', true)
          try {
            const input = { id: crypto.randomUUID(), sessionId, itemId, revision }
            const first = await api.incoming(input)
            const cached = await api.incoming({ ...input, id: crypto.randomUUID() })
            const stale = await api.incoming({
              ...input,
              id: crypto.randomUUID(),
              revision: revision + 1
            })
            return { first, cached, stale }
          } finally {
            await api.setFlag('incoming', false)
          }
        },
        { sessionId, itemId: item.itemId, revision: item.revision }
      )
      assert.equal(result.first.state, 'translated')
      assert.equal(result.first.text, 'Hello, world.')
      assert.deepEqual(result.first, result.cached)
      assert.equal(result.stale.state, 'not-completed')
      assert.equal(record.loopbackRequests - requestsBefore, 1)
      await page.evaluate(() => window.__store.getState().closeSettingsPage())
      return {
        completedJournalRead: true,
        cached: true,
        staleRevisionRejected: true,
        syntheticAgentAndProvider: true
      }
    })
  }
  await step('bot-create-update-delete', async () => {
    const created = await rpc('bots.create', { name: 'Acceptance Bot', agent: 'codex' })
    const bot = created.bot ?? created
    assert.ok(bot.id, JSON.stringify(Object.keys(created)))
    await rpc('bots.update', {
      botId: bot.id,
      updates: { paused: true, name: 'Acceptance Renamed' }
    })
    const list = await rpc('bots.list')
    assert.ok(JSON.stringify(list).includes('Acceptance Renamed'))
    await rpc('bots.delete', { botId: bot.id, deleteFolder: true })
    assert.ok(!JSON.stringify(await rpc('bots.list')).includes(bot.id))
    return { created: true, updated: true, deleted: true, sentMessages: 0 }
  })
  await step('automation-disabled-crud', async () => {
    const created = await rpc('automation.create', {
      name: 'Acceptance disabled',
      prompt: 'Do not run this disabled acceptance fixture.',
      agentId: 'codex',
      workspace,
      rrule: 'FREQ=DAILY;BYHOUR=12;BYMINUTE=0',
      dtstart: Date.now() + 86400000,
      timezone: 'Asia/Shanghai',
      enabled: false
    })
    const automation = created.automation ?? created
    assert.ok(automation.id, JSON.stringify(Object.keys(created)))
    await rpc('automation.update', { id: automation.id, updates: { name: 'Acceptance renamed' } })
    assert.ok(
      JSON.stringify(await rpc('automation.show', { id: automation.id })).includes(
        'Acceptance renamed'
      )
    )
    await rpc('automation.delete', { id: automation.id })
    assert.ok(!JSON.stringify(await rpc('automation.list')).includes(automation.id))
    return { persisted: true, disabled: true, deleted: true }
  })
  await step('browser-loopback', async () => {
    const result = await rpc('browser.tabCreate', {
      url: `http://127.0.0.1:${port}/`,
      worktree: workspace,
      activate: true,
      waitForRegistration: true
    })
    await expect
      .poll(async () => JSON.stringify(await rpc('browser.tabList', { worktree: workspace })))
      .toContain(`127.0.0.1:${port}`)
    const observed = await rpc('browser.eval', {
      worktree: workspace,
      expression:
        'document.querySelector("input").value="Acceptance"; document.querySelector("button").click(); document.querySelector("h1").textContent'
    })
    assert.ok(JSON.stringify(observed).includes('Saved'))
    await rpc('browser.tabClose', { worktree: workspace, index: 0 })
    return { opened: true, pageScriptExecuted: true, closed: true, resultKeys: Object.keys(result) }
  })
  await step('image-account-availability', async () => {
    const result = await page.evaluate(async () => ({
      accounts: await window.api.dravionTools!.imageAccounts(),
      jobs: await window.api.dravionTools!.imageJobs()
    }))
    return {
      accounts: result.accounts.length,
      jobs: result.jobs.length,
      realGeneration: 'not-run-no-isolated-login'
    }
  })
  if (live) {
    const agents = (process.env.DRAVION_ACCEPTANCE_AGENTS ?? 'codex,claude').split(',') as (
      | 'codex'
      | 'claude'
    )[]
    for (const agent of agents) {
      await step(`${agent}-real-chat`, async () => {
        const sessionId = randomUUID()
        const created = await rpc('agentSession.create', {
          worktree: workspace,
          agent,
          envelope: {
            sessionId,
            expectedRuntimeFence: null,
            clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
            payloadFingerprint: structuredAgentSessionCreateFingerprint({
              sessionId,
              worktree: workspace,
              agent
            })
          }
        })
        assert.equal(created.ok, true)
        await page
          .getByText(agent === 'claude' ? 'Claude Chat' : 'Codex Chat', { exact: true })
          .last()
          .click()
        const providers = await page.evaluate((agent) => window.api.ccSwitch!.list(agent), agent)
        const selected =
          providers.find((p) => p.current && p.authentication === 'api') ??
          providers.find(
            (p) => p.authentication === 'api' && !p.unavailableReason && !p.cliUnavailableReason
          )
        assert.ok(selected)
        const model =
          agent === 'codex'
            ? (selected.models.find((m) => m.id === 'gpt-6-astra')?.id ?? selected.models[0].id)
            : (selected.models.find((m) => !['opus', 'fable', 'haiku', 'sonnet'].includes(m.id))
                ?.id ?? selected.models[0].id)
        await page.evaluate((input) => window.api.ccSwitch!.select(input), {
          sessionId,
          route: { app: agent, providerId: selected.id, model }
        })
        const editor = page
          .locator(
            '[data-native-chat-prompt-editor][contenteditable="true"]:visible, [data-native-chat-prompt-editor] [contenteditable="true"]:visible'
          )
          .last()
        await expect(editor).toBeVisible()
        await editor.fill(
          '这是一次应用验收。只回复四个字符“验收通过”，不要使用任何工具，不要读写文件。'
        )
        await editor.press('ControlOrMeta+Enter')
        record.realModelMessages += 1
        let history: any
        await expect
          .poll(
            async () => {
              history = await rpc('agentSession.history', {
                sessionId,
                direction: 'tail',
                limit: 100
              })
              record.chatStatus ??= {}
              record.chatStatus[agent] = {
                latestTurn: history.page?.latestTurn?.turn,
                assistantText: assistantReply(history)
              }
              if (history.page?.latestTurn?.turn?.outcome === 'failed') return 'failed'
              return assistantReply(history) === '验收通过' ? 'passed' : 'waiting'
            },
            { timeout: 120000 }
          )
          .not.toBe('waiting')
        assert.equal(
          assistantReply(history),
          '验收通过',
          safeError(JSON.stringify(history.page?.latestTurn?.turn))
        )
        await page.screenshot({ path: path.join(evidence, `${agent}-reply.png`) })
        await page.reload()
        const reloaded = await rpc('agentSession.history', {
          sessionId,
          direction: 'tail',
          limit: 100
        })
        assert.equal(assistantReply(reloaded), '验收通过')
        const catalog = await rpc('agentSession.modelCatalog', { agent, sessionId })
        assert.equal(catalog.unavailable, undefined)
        await expect(
          page.getByText(`${agent === 'claude' ? 'Claude' : 'Codex'} 尚未登录`, { exact: true })
        ).toHaveCount(0)
        return { provider: selected.name, model, durableReply: true, reloaded: true }
      })
    }
    await step('translation-real-provider', async () => {
      const agent = process.env.DRAVION_ACCEPTANCE_TRANSLATION_APP === 'claude' ? 'claude' : 'codex'
      const providers = await page.evaluate((agent) => window.api.ccSwitch!.list(agent), agent)
      const provider =
        providers.find((p) => p.current && p.authentication === 'api') ??
        providers.find(
          (p) => p.authentication === 'api' && !p.unavailableReason && !p.cliUnavailableReason
        )
      assert.ok(provider)
      const model =
        agent === 'codex'
          ? (provider.models.find((m) => m.id === 'gpt-6-astra')?.id ?? provider.models[0].id)
          : (provider.models.find((m) => !['opus', 'fable', 'haiku', 'sonnet'].includes(m.id))
              ?.id ?? provider.models[0].id)
      record.realTranslations += 1
      const result = await page.evaluate(
        async ({ id, model, agent }) => {
          const api = window.api.nativeChatTranslation!
          await api.selectSource({ kind: 'cc-switch', app: agent, id, model })
          await api.setFlag('outgoing', true)
          try {
            return await api.outgoing({ id: crypto.randomUUID(), text: '早上好。' })
          } finally {
            await api.setFlag('outgoing', false)
          }
        },
        { id: provider.id, model, agent }
      )
      assert.equal(result.state, 'translated')
      assert.match(result.text, /good morning/i)
      return { provider: provider.name, model, text: result.text }
    })
  }
  record.hidden = await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows().every((window) => !window.isVisible())
  )
  assert.equal(record.hidden, true)
}
main()
  .catch((error) => {
    record.fatal = safeError(error)
    process.exitCode = 1
  })
  .finally(async () => {
    if (app) await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: userDataDir })
    server.closeAllConnections()
    await new Promise<void>((resolve) => server.close(() => resolve()))
    record.ccsUnchanged = createHash('sha256').update(readFileSync(ccs)).digest('hex') === ccsHash
    rmSync(temp, { recursive: true, force: true })
    record.profileRemoved = true
    record.passed =
      !record.fatal &&
      record.steps.every((step) => step.status === 'passed') &&
      record.pageErrors.length === 0 &&
      record.ccsUnchanged
    if (!record.passed) process.exitCode = 1
    writeFileSync(path.join(evidence, 'result.json'), JSON.stringify(record, null, 2))
  })
