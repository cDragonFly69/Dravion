import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, expect, it } from 'vitest'
import type { CcSwitchRoute } from '../../shared/cc-switch/cc-switch-types'
import type { BotLaunch } from '../../shared/bots/bot-launch'
import { folderWorkspaceKey } from '../../shared/workspace/identity/workspace-scope'
import type { AgentSessionReserveRequest } from '../runtime/agent-session/ownership/agent-session-reservation-admission'
import {
  closeTestAgentSessionRecordStores,
  openTestAgentSessionRecordStore
} from '../runtime/agent-session/records/agent-session-record-store-test-harness'
import { OrchestrationDb } from '../runtime/orchestration/db/orchestration-db'
import { conversationRecordReader } from '../runtime/orchestration/addressing/session-lineage/structured-session-lineage'
import { makeTestBot } from './bot.test-fixture'
import { openEmptyBotChat, type BotChatTreeHost } from './bot-chat-tree-host'

let directory: string | undefined
let database: OrchestrationDb | undefined

afterEach(async () => {
  database?.close()
  await closeTestAgentSessionRecordStores()
  if (directory) {
    await rm(directory, { recursive: true, force: true })
  }
})

it('reuses only a persisted empty chat matching the current bot route and explicit model options', async () => {
  directory = await mkdtemp(join(tmpdir(), 'tavro-bot-empty-launch-'))
  database = new OrchestrationDb(join(directory, 'orchestration.db'))
  const db = database
  const bot = makeTestBot()
  const route: CcSwitchRoute = {
    app: 'codex',
    providerId: `ccs-${'a'.repeat(64)}`,
    model: 'api-model',
    effort: 'high'
  }
  const newerRoute = { ...route, providerId: `ccs-${'b'.repeat(64)}` }
  const nativeId = '00000000-0000-4000-8000-000000000001'
  const apiId = '00000000-0000-4000-8000-000000000002'
  const newerApiId = '00000000-0000-4000-8000-000000000003'
  let store = await openTestAgentSessionRecordStore(directory)
  const records = [
    { sessionId: nativeId, options: { model: 'native-model', effort: 'high', fastMode: 'true' } },
    { sessionId: apiId, route },
    { sessionId: newerApiId, route: newerRoute }
  ]
  for (const [index, record] of records.entries()) {
    const request: AgentSessionReserveRequest = {
      sessionId: record.sessionId,
      provider: 'codex',
      accountHome: { variable: 'CODEX_HOME', path: join(directory, 'account') },
      location: {
        executionHostId: 'local',
        wslDistro: null,
        workspaceId: folderWorkspaceKey(bot.folderWorkspaceId),
        workspaceKind: 'folder'
      },
      ...(record.route
        ? {
            ccSwitch: { route: record.route, endpointIdentity: 'c'.repeat(64) },
            options: { model: record.route.model, effort: 'high', fastMode: 'true' }
          }
        : { options: record.options }),
      expectedFence: null,
      spawnToken: 'never-started',
      claimKeyId: 'test',
      handoffOperationId: null,
      probe: { outcome: 'pid-absent' },
      now: 1800000000000 + index,
      operation: {
        callerKey: 'bot:test',
        operationId: `1800000000000-${String(index + 1).padStart(32, '0')}`,
        fingerprint: record.sessionId
      }
    }
    await store.founding.commit(request)
  }
  await closeTestAgentSessionRecordStores()
  store = await openTestAgentSessionRecordStore(directory)
  const host: BotChatTreeHost = {
    bots: () => [bot],
    sessionRecords: async () => conversationRecordReader(store),
    db: () => db,
    chatTabs: async () => records.map(({ sessionId }) => ({ sessionId, title: '' })),
    externalConversations: () => [],
    statusRows: () => [],
    automations: () => [],
    automationRuns: () => new Map(),
    recordedWorkers: async () => [],
    dispatchWorkers: async () => [],
    backgroundRuns: { botOfLook: () => null, botOfTidyUp: () => null }
  }
  const native = { model: 'native-model', options: { effort: 'high', fastMode: 'true' } }
  expect(await openEmptyBotChat(host, { ...bot, launch: native })).toBe(nativeId)
  expect(await openEmptyBotChat(host, bot)).toBe(nativeId)
  expect(await openEmptyBotChat(host, { ...bot, launch: { ccSwitch: route } })).toBe(apiId)
  expect(await openEmptyBotChat(host, { ...bot, launch: { ccSwitch: newerRoute } })).toBe(
    newerApiId
  )
  const mismatches: BotLaunch[] = [
    { ...native, model: 'different-native-model' },
    { ...native, options: { effort: 'low' } },
    { ...native, options: { fastMode: 'false' } },
    { ccSwitch: { ...route, providerId: `ccs-${'d'.repeat(64)}` } },
    { ccSwitch: { ...route, model: 'different-api-model' } },
    { ccSwitch: { ...route, effort: 'low' } },
    { ccSwitch: route, options: { fastMode: 'false' } }
  ]
  for (const launch of mismatches) {
    expect(await openEmptyBotChat(host, { ...bot, launch })).toBeNull()
  }
  for (const configurationProblems of [{ launch: true as const }, { workHours: true as const }]) {
    await expect(openEmptyBotChat(host, { ...bot, configurationProblems })).rejects.toThrow(
      'Repair this bot'
    )
  }
})
