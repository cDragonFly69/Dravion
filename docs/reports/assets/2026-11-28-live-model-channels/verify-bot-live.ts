// Reuses bots-workbuddy/verify-ui.ts and this directory's verify-live-models.ts.
import { existsSync, mkdtempSync, readFileSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { _electron, expect, type ElectronApplication } from '@stablyai/playwright-test'
import { resolveCcSwitchCliProvider } from '../../../../src/main/cc-switch/cc-switch-provider'
import type { AgentSessionHistoryPage } from '../../../../src/shared/agent-session/agent-session-wire'
import { latestStructuredAgentSessionUserItem } from '../../../../src/shared/agent-session/requests/structured-agent-session-latest-request'
import type { Bot } from '../../../../src/shared/bot-types'
import { botWorkingNow } from '../../../../src/shared/bots/bot-work-hours'
import {
  isCcSwitchApp,
  isCcSwitchModelId,
  isCcSwitchProviderId
} from '../../../../src/shared/cc-switch/cc-switch-types'
import { assertElectronResolvedIsolatedHome } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { getOrcaElectronLaunchArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args'
import {
  assertRoute,
  builtApp,
  channelPassed,
  check,
  evidence,
  failureCode,
  hash,
  inventory,
  readChannelResults,
  routeOnly,
  sourceDatabase,
  VIEWPORT,
  type Candidate,
  type Rpc
} from './bot-live-catalog'
import { openNewBotChat, prepareBotProfile, selectBotRoute } from './bot-live-ui'
import { finishBotRun, readHistory, verifyBotAnswer } from './bot-live-result'

async function run(requested: Candidate, runName: string): Promise<void> {
  check(
    channelPassed(readChannelResults(), requested),
    'This exact channel/model has no latest passing real-call result'
  )
  check(requested.available, 'Requested channel cannot run through its CLI')
  const resolved = resolveCcSwitchCliProvider(routeOnly(requested), sourceDatabase)
  check(
    resolved.authentication === 'api',
    'Official authentication is excluded from Bot validation'
  )
  check(
    existsSync(path.join(builtApp, 'out/main/index.js')),
    'Build .dravion/live-models before running'
  )
  const resultPath = path.join(evidence, `${runName}-bot-result.json`)
  const screenshotPath = path.join(evidence, `${runName}-bot-answer.png`)
  check(
    !existsSync(resultPath) && !existsSync(screenshotPath),
    'Choose a new --name to preserve previous evidence'
  )
  const caseId = hash(JSON.stringify([requested.app, requested.providerId, requested.model])).slice(
    0,
    16
  )
  const marker = `DRAVION_${caseId.slice(0, 8)}`
  const sourceBefore = hash(readFileSync(sourceDatabase))
  const temporary = mkdtempSync(path.join(tmpdir(), 'dravion-bot-live-'))
  const profile = path.join(temporary, 'profile')
  const record: Record<string, unknown> = {
    startedAt: new Date().toISOString(),
    runName,
    caseId,
    requested: routeOnly(requested),
    providerName: requested.providerName,
    actualResponseModel: 'not-exposed-by-history',
    viewport: VIEWPORT,
    requestSent: false,
    modelRequests: 0,
    status: 'failed',
    pageErrorCount: 0,
    botDeleted: false,
    processExited: false,
    profileRemoved: false
  }
  let stage = 'prepare-isolation'
  let app: ElectronApplication | undefined
  let rpc: Rpc | undefined
  let botId: string | undefined
  let sessionId: string | undefined
  let frame: AgentSessionHistoryPage | undefined
  let processHandle: ReturnType<ElectronApplication['process']> | undefined
  try {
    const isolation = prepareBotProfile(profile)
    stage = 'launch-hidden-app'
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
    const page = await app.firstWindow({ timeout: 30_000 })
    page.setDefaultTimeout(12_000)
    page.on('pageerror', () => {
      record.pageErrorCount = Number(record.pageErrorCount) + 1
    })
    await page.setViewportSize(VIEWPORT)
    await expect(page.getByRole('heading', { name: 'Dravion', exact: true })).toBeVisible()
    record.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    )
    check(record.hidden, 'Electron exposed a visible window')
    rpc = async <T>(method: string, params?: unknown): Promise<T> => {
      const response = await page.evaluate(
        ({ method, params }) => window.api.runtime.call({ method, ...(params ? { params } : {}) }),
        { method, params }
      )
      check(response.ok, `RPC ${method} failed`)
      return response.result as T
    }
    stage = 'create-isolated-bot'
    const workHours = {
      timeZone: 'UTC',
      windows: [
        { weekdays: [((new Date().getUTCDay() + 3) % 7) + 1], startMinute: 0, endMinute: 1 }
      ]
    }
    check(!botWorkingNow({ workHours }), 'Bot background work hours must be closed')
    const created = await rpc<{ bot: Bot }>('bots.create', {
      name: `Live Bot ${runName}`,
      agent: requested.app,
      takingOver: true,
      workHours
    })
    botId = created.bot.id
    await rpc('bots.update', {
      botId,
      updates: { lookAround: { on: false }, tidyUp: { on: false } }
    })
    const bot = (await rpc<{ bots: Bot[] }>('bots.list')).bots.find((entry) => entry.id === botId)
    check(
      bot && !bot.paused && !bot.lookAround?.on && !bot.tidyUp?.on && !botWorkingNow(bot),
      'Bot setup/background automation was not disabled'
    )
    const workspaces = await rpc<{
      folderWorkspaces: { id: string; folderPath: string }[]
    }>('folderWorkspace.list')
    const home = workspaces.folderWorkspaces.find((entry) => entry.id === bot.folderWorkspaceId)
    check(
      home && realpathSync(home.folderPath).startsWith(`${realpathSync(temporary)}${path.sep}`),
      'Bot workspace escaped the isolated project directory'
    )
    record.backgroundDisabled = true
    record.projectIsolated = true
    stage = 'select-bot-source-and-model'
    record.selectedBotRoute = await selectBotRoute(page, rpc, bot, requested)
    stage = 'open-independent-chat-through-ui'
    sessionId = await openNewBotChat(page, rpc, bot)
    const selected = await page.evaluate((id) => {
      if (!window.api.ccSwitch) {
        throw new Error('CC Switch API unavailable')
      }
      return window.api.ccSwitch.selection(id)
    }, sessionId)
    assertRoute(selected.route, requested)
    record.selectedSessionRoute = routeOnly(selected.route)
    record.selectionVerified = true
    record.sessionEntry = 'Bot Chats / New chat'
    frame = await readHistory(rpc, sessionId)
    check(
      !frame.latestTurn &&
        !frame.working &&
        !latestStructuredAgentSessionUserItem(frame.items) &&
        frame.submissions.length === 0,
      'Bot conversation was not empty before its only request'
    )
    check(
      channelPassed(readChannelResults(), requested),
      'Channel result changed before send; request refused'
    )
    check(
      hash(readFileSync(sourceDatabase)) === sourceBefore,
      'CC Switch database changed before send; request refused'
    )
    stage = 'send-one-challenge-through-composer'
    const prompt = `这是一条连接测试。不要调用任何工具，不读取或修改文件。请仅回复：${marker}，2+3=5。`
    await page.locator('[data-native-chat-prompt-editor="true"]').last().fill(prompt)
    await page.getByRole('button', { name: '发送', exact: true }).last().click()
    record.requestSent = true
    record.modelRequests = 1
    stage = 'verify-terminal-and-visible-answer'
    await verifyBotAnswer(page, rpc, sessionId, marker, screenshotPath, resolved.key, record)
  } catch (error) {
    record.status = 'failed'
    record.failedStage = stage
    record.error = failureCode(error)
  } finally {
    await finishBotRun({
      record,
      rpc,
      sessionId,
      botId,
      app,
      processHandle,
      profile,
      temporary,
      sourceBefore,
      resultPath
    })
  }
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      app: { type: 'string' },
      provider: { type: 'string' },
      model: { type: 'string' },
      name: { type: 'string' },
      run: { type: 'boolean', default: false }
    },
    allowPositionals: false
  })
  check(!values.app || isCcSwitchApp(values.app), '--app must be claude or codex')
  check(
    !values.provider || isCcSwitchProviderId(values.provider),
    '--provider must be an exact CC Switch provider ID'
  )
  check(!values.model || isCcSwitchModelId(values.model), '--model must be a valid model ID')
  check(
    !values.name || /^[a-z0-9][a-z0-9-]{0,43}$/.test(values.name),
    '--name must be 1-44 lowercase letters, numbers or hyphens'
  )
  const candidates = inventory().filter(
    (item) =>
      (!values.app || item.app === values.app) &&
      (!values.provider || item.providerId === values.provider) &&
      (!values.model || item.model === values.model)
  )
  if (!values.run) {
    console.log(
      JSON.stringify(
        {
          mode: 'dry',
          modelRequests: 0,
          appLaunched: false,
          officialSourcesExcluded: true,
          candidates,
          eligible: candidates.filter((item) => item.available && item.channelPassed).length
        },
        null,
        2
      )
    )
    return
  }
  check(
    values.app && values.provider && values.model && values.name,
    '--run requires --app, --provider, --model and a unique --name'
  )
  check(
    candidates.length === 1,
    'Exactly one API channel/model must match; official sources are excluded'
  )
  await run(candidates[0], values.name)
}

const keepAlive = setInterval(() => {}, 1000)
main()
  .catch((error) => {
    console.error(JSON.stringify({ status: 'failed-or-refused', error: failureCode(error) }))
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
