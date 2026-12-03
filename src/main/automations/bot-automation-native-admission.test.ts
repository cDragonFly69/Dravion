import { afterEach, expect, it } from 'vitest'
import { makeTestBot } from '../bots/bot.test-fixture'
import { structuredAgentSessionMessageSendMutation } from '../../shared/agent-session/requests/structured-agent-session-send-mutation'
import { commandReceiptScope } from '../native-chat/agent-session-journal/writing/command-receipt-schema'
import {
  createQueuedMessageTestRig,
  type QueuedMessageTestRig
} from '../native-chat/agent-session-wire/host/testing/structured-agent-session-queued-message-rig.test-fixture'
import {
  HOST_TEST_SESSION,
  hostTestMessage,
  hostTestOperationId
} from '../native-chat/agent-session-wire/host/testing/structured-agent-session-host-test-data.test-fixture'
import {
  assertBotAutomationWorkHours,
  BotAutomationDeferredError
} from './bot-automation-work-hours'

let rig: QueuedMessageTestRig | undefined
afterEach(async () => rig?.dispose())

it('writes no native command receipt on deferral, then retries the identical operation after restart', async () => {
  rig = await createQueuedMessageTestRig({ restartable: true })
  const session = rig
  let now = Date.parse('2026-11-27T08:00:00Z')
  const bot = makeTestBot({
    workHours: {
      timeZone: 'UTC',
      windows: [{ startMinute: 9 * 60, endMinute: 17 * 60, weekdays: [6] }]
    }
  })
  const operationId = hostTestOperationId()
  const caller = { callerKey: 'bot-chat:bot-1' }
  const scope = commandReceiptScope(caller.callerKey, 'global')
  const send = () =>
    session.host.send(caller, {
      ...structuredAgentSessionMessageSendMutation({
        sessionId: HOST_TEST_SESSION,
        clientOperationId: operationId,
        expectedRuntimeFence:
          session.store.requireWritableRecord(HOST_TEST_SESSION).lease.runtimeFence,
        body: hostTestMessage('Run the saved automation event'),
        delivery: 'queue-if-active'
      }),
      beforeRun: () => assertBotAutomationWorkHours(bot, { trigger: 'event' }, now)
    })
  await expect(send()).rejects.toBeInstanceOf(BotAutomationDeferredError)
  expect(await session.store.readCommandReceipt(scope, operationId)).toEqual({ verdict: 'absent' })
  expect(await session.submission(operationId)).toBeUndefined()
  expect(await session.drafts()).toEqual([])
  await session.crashRestartHostFromDisk()
  now = Date.parse('2026-11-27T09:00:00Z')
  expect(await send()).toMatchObject({
    ok: true,
    replayed: false,
    value: { clientMessageId: operationId }
  })
  // Durable acceptance precedes provider startup and handover; read history after delivery parks.
  await session.host.collaboratorsForTests().conversationDelivery.loop.wake(HOST_TEST_SESSION)
  const accepted = await session.store.readCommandReceipt(scope, operationId)
  expect(accepted.verdict).toBe('readable')
  expect(await send()).toMatchObject({
    ok: true,
    replayed: true,
    value: { clientMessageId: operationId }
  })
  expect(await session.store.readCommandReceipt(scope, operationId)).toEqual(accepted)
  const submission = await session.submission(operationId)
  expect(submission?.clientMessageId).toBe(operationId)
  expect(submission?.handedOverAt).toBeDefined()
})
