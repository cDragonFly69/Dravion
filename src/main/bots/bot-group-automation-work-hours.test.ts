import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import type { TavroRuntimeService } from '../runtime/tavro-runtime'
import type { AutomationRunMessage } from '../../shared/automations/automation-run-message'
import { BotAutomationDeferredError } from '../automations/bot-automation-work-hours'
import {
  createQueuedMessageTestRig,
  type QueuedMessageTestRig
} from '../native-chat/agent-session-wire/host/testing/structured-agent-session-queued-message-rig.test-fixture'
import { eventually } from '../native-chat/agent-session-wire/host/testing/structured-agent-session-queued-message-rig-provider.test-fixture'
import { hostTestOperationId } from '../native-chat/agent-session-wire/host/testing/structured-agent-session-host-test-data.test-fixture'
import { setStructuredAgentSessionHost } from '../native-chat/agent-session-wire/host/structured-agent-session-registry'
import { OrchestrationDb } from '../runtime/orchestration/db/orchestration-db'
import { makeTestBot } from './bot.test-fixture'
import { sendBotGroupAutomationRun } from './bot-group-automation-run'
import { BotGroupRuntime } from './bot-group-runtime'

const SESSION = 'bot-group-member-reviewer'
const OFF_DUTY = Date.parse('2026-11-27T08:00:00Z')
const ON_DUTY = Date.parse('2026-11-27T09:00:00Z')

let rig: QueuedMessageTestRig | undefined
let database: OrchestrationDb | undefined

afterEach(async () => {
  setStructuredAgentSessionHost(null)
  database?.close()
  await rig?.dispose()
  vi.useRealTimers()
})

it('keeps one group post pending across restart until its automation retries the same operation', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(OFF_DUTY)
  rig = await createQueuedMessageTestRig({ sessionId: SESSION })
  const session = rig
  const databasePath = join(session.root, 'groups.db')
  const bot = makeTestBot({
    workHours: {
      timeZone: 'UTC',
      windows: [{ startMinute: 9 * 60, endMinute: 17 * 60, weekdays: [6] }]
    }
  })
  const open = () => {
    database = new OrchestrationDb(databasePath)
    const runtime = {
      bots: { list: () => [bot], enabled: () => true },
      getOrchestrationDb: () => database!,
      ensureStructuredAgentSessionHost: async () => setStructuredAgentSessionHost(session.host),
      notifyBotGroupsChanged: () => {}
    }
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: group delivery uses the real stores and host through only these runtime methods.
    return new BotGroupRuntime(runtime as unknown as TavroRuntimeService)
  }
  let groups = open()
  groups.store.put({
    id: 'room-1',
    name: 'Reports',
    hostId: 'local',
    revision: 1,
    folder: session.root,
    folderWorkspaceId: 'folder:reports',
    createdAt: OFF_DUTY,
    members: [{ botId: bot.id, sessionId: SESSION }],
    replyMode: { kind: 'all' }
  })
  const automationRun: AutomationRunMessage = {
    runId: 'run-1',
    automation: {
      id: 'automation-1',
      name: 'Report',
      enabled: true,
      nextRunAt: ON_DUTY,
      updatedAt: OFF_DUTY,
      dtstart: OFF_DUTY,
      rrule: 'FREQ=DAILY',
      workspaceId: null
    },
    trigger: 'event',
    instructionsLength: 6
  }
  const operationId = hostTestOperationId()
  const send = () =>
    sendBotGroupAutomationRun(groups, bot, SESSION, 'Report', {
      messageId: operationId,
      automationRun
    })
  await expect(send()).rejects.toBeInstanceOf(BotAutomationDeferredError)
  expect(groups.store.pending()).toHaveLength(1)
  const waiting = groups.store.operationMessage(operationId)!
  expect(waiting.turns[0].error).toBeUndefined()
  expect(await session.submission(operationId)).toBeUndefined()
  database!.close()
  await session.crashRestartHostFromDisk()
  groups = open()
  vi.setSystemTime(ON_DUTY)
  groups.resumePending()
  expect(groups.deliveries.size).toBe(0)
  expect(await session.submission(operationId)).toBeUndefined()
  const delivered = send()
  await eventually(async () => expect(await session.submission(operationId)).toBeDefined())
  await session.settleAccepted(operationId, 'report-1')
  expect(await delivered).toMatchObject({ sessionId: SESSION, clientMessageId: operationId })
  expect(groups.store.pending()).toEqual([])
  expect(groups.store.roomMessages('room-1', undefined, 10)).toHaveLength(1)
  expect(groups.store.operationMessage(operationId)?.id).toBe(waiting.id)
  expect((await session.submission(operationId))?.clientMessageId).toBe(operationId)
})
