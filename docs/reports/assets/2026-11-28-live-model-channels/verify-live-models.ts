import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import {
  listCcSwitchProviders,
  resolveCcSwitchCliProvider
} from '../../../../src/main/cc-switch/cc-switch-provider'
import { CC_SWITCH_CLAUDE_MODEL_ENV } from '../../../../src/main/cc-switch/cc-switch-settings'
import { readCcSwitchCodexConfig } from '../../../../src/main/cc-switch/cc-switch-codex-config'
import { getE2ECompletedOnboardingProfile } from '../../../../tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import {
  createElectronHomeIsolation,
  assertElectronResolvedIsolatedHome
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { getOrcaElectronLaunchArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import {
  structuredAgentSessionCreateFingerprint,
  createStructuredAgentSessionOperationId,
  structuredAgentSessionPayloadFingerprint
} from '../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation'
import {
  latestStructuredAgentSessionFailure,
  structuredAgentSessionTurnAssistantMessage,
  latestStructuredAgentSessionUserItem
} from '../../../../src/shared/agent-session/requests/structured-agent-session-latest-request'
import { readAgentJournalTurnOutcome } from '../../../../src/shared/agent-session/lifecycle/records/agent-session-turn-record'
import { compareAgentJournalItems } from '../../../../src/shared/agent-session/journal/agent-session-journal-position'
import { isRootAgentJournalItem } from '../../../../src/shared/agent-session/journal/agent-session-journal-producer'
import type { AgentSessionHistoryPage } from '../../../../src/shared/agent-session/agent-session-wire'

const root = process.cwd()
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-live-model-channels')
const builtApp = path.join(root, '.dravion/live-models')
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')
const args = process.argv.slice(2)
const argument = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')
const sourceDatabase = path.join(homedir(), '.cc-switch/cc-switch.db')
const secrets = new Set<string>()
const safe = (value: unknown) => {
  let text = String(value)
  for (const secret of secrets) text = text.split(secret).join('[redacted]')
  return text
    .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
    .replace(/\bsk-[A-Za-z0-9_*-]+/g, '[redacted]')
    .replace(/\*{3,}[A-Za-z0-9_-]+/g, '[redacted]')
    .replace(/https?:\/\/[^\s"<>]+/g, '[endpoint]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
    .slice(0, 1200)
}
const save = (file: string, value: unknown) =>
  writeFileSync(
    path.join(evidence, file),
    JSON.stringify(JSON.parse(safeJSON(value)), null, 2) + '\n'
  )
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function inventory() {
  const db = new DatabaseSync(sourceDatabase, { readOnly: true })
  try {
    const rows = db
      .prepare(
        "SELECT id, app_type, settings_config FROM providers WHERE app_type IN ('claude','codex')"
      )
      .all()
    return (['claude', 'codex'] as const).flatMap((app) =>
      listCcSwitchProviders(app).map((provider) => {
        const row = rows.find(
          (row) =>
            row.app_type === app && `ccs-${hash(JSON.stringify([app, row.id]))}` === provider.id
        )!
        const settings = JSON.parse(String(row.settings_config))
        const env = settings.env ?? {}
        const codex = app === 'codex' ? readCcSwitchCodexConfig(settings.config) : {}
        for (const value of [
          env.ANTHROPIC_AUTH_TOKEN,
          env.ANTHROPIC_API_KEY,
          settings.auth?.OPENAI_API_KEY,
          codex.bearerToken
        ]) {
          if (typeof value === 'string' && value.length >= 6) secrets.add(value)
        }
        const configured =
          app === 'claude'
            ? [...CC_SWITCH_CLAUDE_MODEL_ENV.map((key) => env[key])]
            : [
                codex.model,
                ...(settings.modelCatalog?.models ?? []).map((model) => model.id ?? model.model)
              ]
        const models = [
          ...new Set(
            configured.filter(
              (value): value is string =>
                typeof value === 'string' && provider.models.some((model) => model.id === value)
            )
          )
        ]
        if (models.length === 0) models.push(app === 'claude' ? 'sonnet' : 'gpt-5.5')
        return {
          app,
          providerId: provider.id,
          name: provider.name,
          authentication: provider.authentication,
          unavailable: provider.unavailableReason ?? provider.cliUnavailableReason ?? null,
          models
        }
      })
    )
  } finally {
    db.close()
  }
}

async function main() {
  mkdirSync(evidence, { recursive: true })
  const providers = inventory()
  const quotaFile = path.join(
    evidence,
    existsSync(path.join(evidence, 'quota-live-fixed.json'))
      ? 'quota-live-fixed.json'
      : 'quota-live.json'
  )
  const quotas = existsSync(quotaFile) ? JSON.parse(readFileSync(quotaFile, 'utf8')).providers : []
  save('inventory.json', { date: '2026-11-28', providers, modelRequests: 0 })
  if (!args.includes('--run')) {
    console.log(
      JSON.stringify({
        providers: providers.length,
        cases: providers.reduce((sum, item) => sum + item.models.length, 0),
        modelRequests: 0
      })
    )
    return
  }
  const selected = providers
    .filter((provider) => !argument('--app') || provider.app === argument('--app'))
    .filter((provider) => !argument('--provider') || provider.providerId === argument('--provider'))
    .filter(
      (provider) =>
        !argument('--providers') ||
        argument('--providers')!.split(',').includes(provider.providerId)
    )
    .filter((provider) =>
      args.includes('--official')
        ? provider.authentication === 'official'
        : provider.authentication === 'api'
    )
  const cases = selected
    .flatMap((provider) =>
      (args.includes('--first-model') ? provider.models.slice(0, 1) : provider.models).map(
        (model) => ({
          ...provider,
          model,
          caseId: hash(JSON.stringify([provider.app, provider.providerId, model])).slice(0, 16)
        })
      )
    )
    .filter((item) => !argument('--model') || item.model === argument('--model'))
  const runName = argument('--name') ?? `live-${Date.now()}`
  assert.match(runName, /^[a-z0-9-]+$/)
  assert.equal(
    existsSync(path.join(evidence, `${runName}-result.json`)),
    false,
    'Use a new run name to preserve prior attempts'
  )
  const previous = existsSync(path.join(evidence, 'results.json'))
    ? JSON.parse(readFileSync(path.join(evidence, 'results.json'), 'utf8'))
    : { cases: [] }
  const previousCases = previous.cases as any[]
  const pending = cases
    .filter(
      (item) =>
        args.includes('--repeat') ||
        !previousCases.some((done) => done.caseId === item.caseId && done.requestSent)
    )
    .slice(0, argument('--limit') ? Number(argument('--limit')) : undefined)
  const record: any = {
    startedAt: new Date().toISOString(),
    runName,
    viewport: { width: 1440, height: 900 },
    hidden: null,
    cases: [],
    pageErrors: [],
    sourceDatabaseBefore: hash(readFileSync(sourceDatabase)),
    modelRequests: 0
  }
  const temporary = mkdtempSync('/private/tmp/dravion-live-models-')
  const profile = path.join(temporary, 'profile')
  let sourceAuth: string | undefined
  let sourceAuthBefore: string | undefined
  let app, page, processHandle
  try {
    mkdirSync(profile)
    const seed = getE2ECompletedOnboardingProfile()
    writeFileSync(
      path.join(profile, 'orca-data.json'),
      JSON.stringify({
        ...seed,
        ui: { ...seed.ui, rightSidebarOpen: false },
        settings: {
          ...seed.settings,
          telemetry: { ...seed.settings.telemetry, optedIn: false },
          theme: 'dark',
          uiLanguage: 'zh',
          experimentalAppRail: true
        }
      })
    )
    copyFileSync(path.join(root, 'package.json'), path.join(builtApp, 'package.json'))
    for (const directory of ['node_modules', 'resources', 'src', 'config', 'cloud', 'native']) {
      if (!existsSync(path.join(builtApp, directory)))
        symlinkSync(path.join(root, directory), path.join(builtApp, directory))
    }
    const isolation = createElectronHomeIsolation({
      inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'zh_CN.UTF-8' },
      launchEnv: {},
      extraEnv: {},
      userDataDir: profile
    })
    mkdirSync(path.join(isolation.isolatedHome, '.cc-switch'))
    symlinkSync(sourceDatabase, path.join(isolation.isolatedHome, '.cc-switch/cc-switch.db'))
    const officialEnv: Record<string, string> = {}
    if (pending.some((item) => item.authentication === 'official')) {
      assert.ok(
        pending.every((item) => item.app === 'codex'),
        'Claude official login is absent from the inspected standard credential sources'
      )
      const probe = JSON.parse(
        readFileSync(path.join(evidence, 'official-auth-isolation-result.json'), 'utf8')
      )
      assert.equal(
        probe.passed,
        true,
        'Official auth protection must pass its synthetic probe first'
      )
      assert.equal(probe.binaryVersion, 'codex-cli 0.172.0')
      sourceAuth = realpathSync(path.join(homedir(), '.codex/auth.json'))
      sourceAuthBefore = hash(readFileSync(sourceAuth))
      const auth = JSON.parse(readFileSync(sourceAuth, 'utf8'))
      assert.equal(auth.auth_mode, 'chatgpt')
      assert.ok(auth.tokens?.access_token)
      for (const value of Object.values(auth.tokens))
        if (typeof value === 'string' && value.length >= 6) secrets.add(value)
      const codex = path.join(isolation.isolatedHome, '.codex')
      mkdirSync(codex)
      symlinkSync(sourceAuth, path.join(codex, 'auth.json'))
      writeFileSync(
        path.join(codex, 'config.toml'),
        'cli_auth_credentials_store = "file"\nforced_login_method = "chatgpt"\n'
      )
      const protection = path.join(temporary, 'protect-auth.sb')
      const protectedPaths = [
        ...new Set([
          path.join(homedir(), '.codex'),
          realpathSync(path.join(homedir(), '.codex')),
          path.dirname(sourceAuth)
        ])
      ]
      writeFileSync(
        protection,
        [
          '(version 1)',
          '(allow default)',
          ...protectedPaths.map((file) => `(deny file-write* (subpath ${JSON.stringify(file)}))`)
        ].join('\n')
      )
      const protectedBin = path.join(temporary, 'bin')
      mkdirSync(protectedBin)
      const protectedCodex = path.join(protectedBin, 'codex')
      const codexBinary =
        '/opt/homebrew/lib/node_modules/@openai/codex/node_modules/@openai/codex-darwin-arm64/vendor/aarch64-apple-darwin/bin/codex'
      assert.ok(existsSync(codexBinary))
      const shellQuote = (value: string) => `'${value.replaceAll("'", "'\\''")}'`
      writeFileSync(
        protectedCodex,
        `#!/bin/sh\nprintf used > ${shellQuote(path.join(temporary, 'auth-sandbox-used'))}\nexec /usr/bin/sandbox-exec -f ${shellQuote(protection)} ${shellQuote(codexBinary)} "$@"\n`,
        { mode: 0o700 }
      )
      officialEnv.PATH = `${protectedBin}${path.delimiter}${isolation.env.PATH}`
      officialEnv.CODEX_REFRESH_TOKEN_URL_OVERRIDE = 'dravion-auth-refresh-disabled'
      officialEnv.CODEX_REVOKE_TOKEN_URL_OVERRIDE = 'dravion-auth-refresh-disabled'
      record.officialAuthProtection = {
        readOnlySymlink: true,
        sourceWritesDenied: true,
        refreshAndRevokeDisabled: true,
        credentialsCopied: false
      }
    }
    app = await _electron.launch({
      args: getOrcaElectronLaunchArgs(path.join(builtApp, 'out/main/index.js'), false),
      env: {
        ...isolation.env,
        ...officialEnv,
        ORCA_BACKGROUND_LAUNCH: '1',
        ORCA_E2E_HEADLESS: '1',
        NODE_ENV: 'development'
      },
      timeout: 45000
    })
    processHandle = app.process()
    assertElectronResolvedIsolatedHome(
      await app.evaluate(({ app }) => app.getPath('home')),
      isolation
    )
    page = await app.firstWindow({ timeout: 30000 })
    page.setDefaultTimeout(12000)
    page.on('pageerror', (error) => record.pageErrors.push(safe(error.message)))
    await page.setViewportSize(record.viewport)
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    record.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((win) => !win.isVisible())
    )
    assert.equal(record.hidden, true)
    const rpc = async (method: string, params?: unknown) => {
      const response = await page.evaluate(
        ({ method, params }) => window.api.runtime.call({ method, ...(params ? { params } : {}) }),
        { method, params }
      )
      if (!response.ok) throw new Error(safe(JSON.stringify(response.error)))
      return response.result
    }
    const project = path.join(temporary, 'live-model-check')
    mkdirSync(project)
    writeFileSync(
      path.join(project, 'README.md'),
      'Synthetic model connectivity check. No repository or private files.\n'
    )
    await rpc('repo.add', { path: project, kind: 'folder' })
    const workspace = (await rpc('worktree.list', {})).worktrees.find(
      (item) => item.path === project
    ).id
    await page.reload()
    await page.locator('[data-worktree-id]').filter({ hasText: 'live-model-check' }).first().click()
    for (const item of pending) {
      const result: any = {
        runName,
        app: item.app,
        providerId: item.providerId,
        name: safe(item.name),
        model: item.model,
        caseId: item.caseId,
        startedAt: new Date().toISOString(),
        requestSent: false,
        actualResponseModel: 'not-exposed-by-history'
      }
      const start = Date.now()
      let sessionId: string | undefined
      let frame: AgentSessionHistoryPage | undefined
      let cleanupFailed = false
      try {
        result.quota =
          quotas.find((provider) => provider.providerId === item.providerId)?.quota
            ?.classification ?? 'unknown'
        if (result.quota === 'zero') {
          result.status = 'skipped-zero-quota'
          continue
        }
        if (item.unavailable) throw new Error(item.unavailable)
        resolveCcSwitchCliProvider({
          app: item.app,
          providerId: item.providerId,
          model: item.model
        })
        sessionId = randomUUID()
        const params = {
          worktree: workspace,
          agent: item.app,
          envelope: {
            sessionId,
            expectedRuntimeFence: null,
            clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
            payloadFingerprint: structuredAgentSessionCreateFingerprint({
              sessionId,
              worktree: workspace,
              agent: item.app
            })
          }
        }
        const created = await rpc('agentSession.create', params)
        assert.equal(created.ok, true, safe(JSON.stringify(created.error)))
        await page
          .getByText(item.app === 'claude' ? 'Claude Chat' : 'Codex Chat', { exact: true })
          .last()
          .click()
        if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape')
        await page.getByRole('button', { name: /^模型/ }).first().click()
        const dialog = page.getByRole('dialog')
        await expect(dialog.getByRole('group', { name: 'API 供应商', exact: true })).toBeVisible()
        const sources = await page.evaluate((app) => window.api.ccSwitch.list(app), item.app)
        const duplicateIndex = sources
          .filter((source) => source.name === item.name)
          .findIndex((source) => source.id === item.providerId)
        assert.ok(duplicateIndex >= 0, 'Provider must be present in the UI catalog')
        await dialog
          .getByRole('button', { name: item.name, exact: true })
          .nth(duplicateIndex)
          .click()
        const option = dialog.locator('[role="option"][data-value]')
        const values = await option.evaluateAll((elements) =>
          elements.map((entry) => entry.getAttribute('data-value'))
        )
        const optionIndex = values.indexOf(item.model)
        assert.ok(optionIndex >= 0, 'Configured model must be present in the rendered picker')
        await expect(option.nth(optionIndex)).not.toHaveAttribute('aria-disabled', 'true')
        await option.nth(optionIndex).click()
        await expect(dialog.getByRole('group', { name: 'API 供应商', exact: true })).toHaveCount(0)
        const selected = await page.evaluate((id) => window.api.ccSwitch.selection(id), sessionId)
        assert.equal(selected.route.providerId, item.providerId)
        assert.equal(selected.route.model, item.model)
        result.selectionVerified = true
        const before = await rpc('agentSession.history', {
          sessionId,
          direction: 'tail',
          limit: 200
        })
        assert.equal(before.ok, true)
        assert.ok(!before.page.latestTurn, 'Each test must start in an empty session')
        const marker = `DRAVION_${item.caseId.slice(0, 8)}`
        const prompt = `这是一条连接测试。不要调用任何工具，不读取或修改文件。请仅回复：${marker}，2+3=5。`
        const editor = page.locator('[data-native-chat-prompt-editor="true"]').last()
        await editor.fill(prompt)
        await page.getByRole('button', { name: '发送', exact: true }).last().click()
        result.requestSent = true
        record.modelRequests++
        const sent = Date.now()
        let completedAt: number | undefined
        while (Date.now() - sent < 55000) {
          const history = await rpc('agentSession.history', {
            sessionId,
            direction: 'tail',
            limit: 200
          })
          assert.equal(history.ok, true, 'History reset during test')
          frame = history.page
          if (
            !frame!.working &&
            frame!.submissions.some((entry) => entry.dispatchState === 'rejected')
          )
            break
          if (!frame!.working && frame!.latestTurn?.turn.state === 'completed') {
            completedAt ??= Date.now()
            const answer = structuredAgentSessionTurnAssistantMessage(
              [...frame!.items].sort(compareAgentJournalItems),
              frame!.latestTurn.itemId
            )
            if (
              readAgentJournalTurnOutcome(frame!.latestTurn.turn) !== 'success' ||
              answer ||
              Date.now() - completedAt >= 3000
            )
              break
          }
          await pause(300)
        }
        result.elapsedMs = Date.now() - sent
        assert.ok(frame)
        assert.ok(
          !frame.hasOlder && !frame.hasNewer && !frame.items.some((entry) => entry.shortened),
          'Short test history must be complete'
        )
        const items = [...frame.items].sort(compareAgentJournalItems)
        const userItem = latestStructuredAgentSessionUserItem(items)
        result.userMessageVerified = Boolean(
          userItem && JSON.stringify(userItem.body).includes(marker)
        )
        const latest = frame.latestTurn
        result.messageShape = items.map((entry) => ({
          kind: entry.body.kind,
          root: isRootAgentJournalItem(entry),
          latestTurn:
            entry.turnScope?.kind === 'turn' && entry.turnScope.turnItemId === latest?.itemId,
          ...(entry.body.kind === 'message'
            ? {
                role: entry.body.role,
                blocks: entry.body.blocks.map((block) => block.type),
                textCharacters: entry.body.blocks.reduce(
                  (count, block) => count + (block.type === 'text' ? block.text.length : 0),
                  0
                )
              }
            : {})
        }))
        const answer = latest
          ? structuredAgentSessionTurnAssistantMessage(items, latest.itemId)
          : ''
        const failure = latestStructuredAgentSessionFailure(items, frame.submissions)
        result.answer = safe(answer)
        result.turnState = latest?.turn.state ?? null
        result.outcome = readAgentJournalTurnOutcome(latest?.turn)
        result.working = frame.working
        result.failure = failure
          ? { kind: failure.kind, detail: safe(failure.detail?.text ?? '') }
          : null
        result.diagnostics = items
          .filter((entry) => entry.body.kind === 'status')
          .map((entry) => ({
            kind: entry.body.kind === 'status' ? (entry.body.failure?.kind ?? null) : null,
            text: safe(entry.body.kind === 'status' ? entry.body.text : '')
          }))
          .slice(-6)
        const finished = result.turnState === 'completed' && !frame.working
        const challengePassed = answer.includes(marker) && /2\s*\+\s*3\s*=\s*5/.test(answer)
        result.status =
          finished && result.outcome === 'success' && result.userMessageVerified && challengePassed
            ? 'passed'
            : finished || failure
              ? 'failed'
              : 'timeout'
        const options = await rpc('agentSession.options', { sessionId })
        result.modelOptions = {
          current: options.current?.model ?? null,
          confirmed: options.current?.confirmed?.includes('model') ?? false
        }
        if (result.status === 'passed') {
          const answerItem = items.findLast(
            (entry) =>
              entry.body.kind === 'message' &&
              entry.body.role === 'assistant' &&
              isRootAgentJournalItem(entry) &&
              entry.turnScope?.kind === 'turn' &&
              entry.turnScope.turnItemId === latest?.itemId
          )
          assert.ok(answerItem)
          const row = page
            .locator('[data-native-chat-message-id]')
            .filter({ hasText: marker })
            .last()
          await expect(row).toBeVisible()
          await row.screenshot({
            path: path.join(evidence, `${runName}-${item.caseId}.png`),
            animations: 'disabled'
          })
          result.answerVisible = true
        }
      } catch (error) {
        result.status = 'failed'
        result.error = safe(error instanceof Error ? error.message : error)
        result.uiAlerts = (await page.getByRole('alert').allTextContents()).map(safe)
      } finally {
        result.totalMs = Date.now() - start
        if (sessionId) {
          try {
            if (frame?.working || result.status === 'timeout') {
              const stopped = await rpc('agentSession.cancel', {
                envelope: {
                  sessionId,
                  expectedRuntimeFence: frame?.fence ?? null,
                  clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
                  payloadFingerprint: structuredAgentSessionPayloadFingerprint({
                    method: 'agentSession.cancel',
                    sessionId,
                    fields: {}
                  })
                }
              })
              result.cancelled = stopped.ok === true
            }
          } catch (error) {
            result.cancelError = safe(error)
          }
          try {
            const deleted = await rpc('agentSession.delete', { sessionId })
            result.sessionDeleted = deleted.outcome === 'deleted'
            assert.ok(result.sessionDeleted, 'Test session did not stop and delete')
          } catch (error) {
            result.cleanupError = safe(error)
            cleanupFailed = true
          }
        }
        record.cases.push(result)
        save(`${runName}-result.json`, JSON.parse(safeJSON(record)))
        save('results.json', { date: '2026-11-28', cases: [...previousCases, ...record.cases] })
        console.log(
          JSON.stringify({
            app: result.app,
            name: result.name,
            model: result.model,
            status: result.status,
            requestSent: result.requestSent,
            elapsedMs: result.elapsedMs,
            error: result.error
          })
        )
      }
      if (cleanupFailed) throw new Error('Stopping the batch because test-session cleanup failed')
    }
  } catch (error) {
    record.fatalError = safe(error)
    throw new Error(record.fatalError)
  } finally {
    if (app) await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile })
    record.processExited =
      !processHandle || processHandle.exitCode !== null || processHandle.signalCode !== null
    if (sourceAuth) record.authSandboxUsed = existsSync(path.join(temporary, 'auth-sandbox-used'))
    rmSync(temporary, { recursive: true, force: true })
    record.profileRemoved = !existsSync(temporary)
    record.sourceDatabaseUnchanged =
      record.sourceDatabaseBefore === hash(readFileSync(sourceDatabase))
    if (sourceAuth) record.sourceAuthUnchanged = sourceAuthBefore === hash(readFileSync(sourceAuth))
    record.finishedAt = new Date().toISOString()
    save(`${runName}-result.json`, JSON.parse(safeJSON(record)))
  }
}

function safeJSON(value: unknown) {
  let text = JSON.stringify(value)
  for (const secret of secrets) text = text.split(secret).join('[redacted]')
  return text
}

const keepAlive = setInterval(() => {}, 1000)
main()
  .catch((error) => {
    console.error(safe(error))
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
