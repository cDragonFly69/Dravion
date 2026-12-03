import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Automation } from '../../shared/automations/automation-definition'
import type { AutomationRun } from '../../shared/automations/history/automation-run'
import { makeTestBot } from '../bots/bot.test-fixture'
import { closeTestStores, createStore, testState } from '../persistence/persistence-test-harness'
import { runDueAutomations } from './automation-due-runs'
import { requestAutomationDispatch } from './dispatch/automation-dispatch-request'
import { describeScheduledRefusal } from './dispatch/dispatch-refusal'
import { createAutomationRunWriter } from './run-history/run-writer'
import { resolveAutomationRunTarget } from './ownership/run-target-resolution'
import { AutomationRunCompletionWatcher } from './observation/run-completion-watcher'
import {
  BotAutomationDeferredError,
  assertBotAutomationWorkHours
} from './bot-automation-work-hours'

const OFF_DUTY = Date.parse('2026-11-27T08:00:00Z')
const ON_DUTY = Date.parse('2026-11-27T09:00:00Z')

beforeEach(() => {
  testState.dir = mkdtempSync(join(tmpdir(), 'bot-work-hours-'))
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(OFF_DUTY)
})

afterEach(async () => {
  await closeTestStores()
  vi.useRealTimers()
  rmSync(testState.dir, { recursive: true, force: true })
})

function setup() {
  const store = createStore()
  const group = store.createProjectGroup({
    name: 'Bots',
    parentPath: testState.dir,
    connectionId: null,
    parentGroupId: null,
    createdFrom: 'manual'
  })
  const folder = store.createFolderWorkspace({
    projectGroupId: group.id,
    folderPath: testState.dir
  })
  const bot = makeTestBot({
    folderWorkspaceId: folder.id,
    workHours: {
      timeZone: 'UTC',
      windows: [{ startMinute: 9 * 60, endMinute: 17 * 60, weekdays: [6] }]
    }
  })
  store.saveBot(bot)
  const automation = store.createAutomation({
    name: 'Employee report',
    prompt: 'Report the queued event.',
    agentId: bot.agent,
    projectId: '',
    bot: { botId: bot.id, runsIn: 'new', resultsTo: 'none' },
    workspaceMode: 'existing',
    timezone: 'UTC',
    rrule: 'FREQ=DAILY;BYHOUR=12;BYMINUTE=0',
    dtstart: OFF_DUTY,
    missedRunGraceMinutes: 1
  })
  return { store, bot, automation }
}

function dispatcher(
  store: ReturnType<typeof createStore>,
  launch: () => Promise<void> = async () => {}
) {
  const runs = createAutomationRunWriter(store, null)
  const resolveTarget = (automation: Automation) => resolveAutomationRunTarget(store, automation)
  const dispatch = (automation: Automation, run: AutomationRun) =>
    requestAutomationDispatch(
      {
        store,
        runs,
        isActive: () => true,
        launcher: () => null,
        resolveTarget,
        botDispatcher: async ({ target }) => {
          await launch()
          return {
            workspaceId: target.workspaceId,
            sessionKind: 'chat',
            chatSessionId: 'chat-1',
            terminalSessionId: null
          }
        },
        runPrecheck: async () => null,
        markDispatchResult: (result) => runs.updateRun(result),
        watchRun: () => {}
      },
      automation,
      run,
      resolveTarget(automation)
    )
  const tick = () =>
    runDueAutomations({
      ctx: {
        store,
        runs,
        wakeGateDelayMs: 0,
        inLane: async (_id, operation) => operation(),
        describeRefusal: async (target) => describeScheduledRefusal({ target, canDispatch: true }),
        resolveTarget,
        dispatch,
        launch: () => {
          throw new Error('No new occurrence is due in this test.')
        },
        once: null
      },
      now: Date.now(),
      isActive: () => true,
      captureTarget: (automation) => automation
    })
  return { runs, dispatch, tick }
}

describe('durable bot work-hour admission', () => {
  it('keeps the same event pending across restart and redrives it once inside working hours', async () => {
    const { store, automation, bot } = setup()
    const first = dispatcher(store)
    const run = await first.runs.createRun(automation, OFF_DUTY, 'event', {
      key: 'event-1',
      triggerId: 'trigger-1',
      source: 'github',
      event: 'issue_opened',
      occurredAt: OFF_DUTY
    })
    const waiting = await first.dispatch(automation, run)
    expect(waiting).toMatchObject({
      id: run.id,
      status: 'pending',
      errorCode: 'botOutsideWorkHours',
      startedAt: null,
      dispatchedAt: null,
      chatSessionId: null,
      event: { key: 'event-1' }
    })
    expect(store.listAutomations()[0].lastRunAt).toBeUndefined()
    await closeTestStores()
    const reopened = createStore()
    const next = dispatcher(reopened)
    const watcher = new AutomationRunCompletionWatcher({
      observer: {
        resolveRunTerminal: () => null,
        observeCompletion: async () => ({ status: 'completed' })
      },
      readRun: (automationId, runId) =>
        reopened.listAutomationRuns(automationId).find((entry) => entry.id === runId) ?? null,
      markDispatchResult: (result) => next.runs.updateRun(result)
    })
    watcher.reconcileRetainedRuns(reopened.listAutomationRuns())
    await next.tick()
    expect(reopened.listAutomationRuns()[0].status).toBe('pending')
    vi.setSystemTime(ON_DUTY)
    reopened.saveBot({ ...bot, paused: true })
    await next.tick()
    expect(reopened.listAutomationRuns()[0].status).toBe('pending')
    reopened.saveBot(bot)
    await next.tick()
    await next.tick()
    expect(reopened.listAutomationRuns()).toHaveLength(1)
    expect(reopened.listAutomationRuns()[0]).toMatchObject({
      id: run.id,
      status: 'dispatched',
      dispatchedAt: ON_DUTY,
      event: { key: 'event-1' }
    })
    watcher.dispose()
  })

  it('returns an unadmitted busy or late-start run to pending while manual runs are allowed', async () => {
    const { store, automation, bot } = setup()
    const manual = dispatcher(store)
    const manualRun = await manual.runs.createRun(automation, OFF_DUTY, 'manual')
    expect((await manual.dispatch(automation, manualRun)).status).toBe('dispatched')
    vi.setSystemTime(ON_DUTY)
    const busy = dispatcher(store, async () => {
      throw new BotAutomationDeferredError('botChatBusy', bot.name)
    })
    const busyRun = await busy.runs.createRun(automation, ON_DUTY, 'scheduled')
    expect(await busy.dispatch(automation, busyRun)).toMatchObject({
      status: 'pending',
      errorCode: 'botChatBusy',
      startedAt: null,
      dispatchedAt: null
    })
    expect(store.listAutomations()[0].lastRunAt).toBe(OFF_DUTY)
    const late = dispatcher(store, async () => {
      vi.setSystemTime(Date.parse('2026-11-27T17:00:00Z'))
      assertBotAutomationWorkHours(bot, busyRun)
    })
    expect(await late.dispatch(automation, busyRun)).toMatchObject({
      status: 'pending',
      errorCode: 'botOutsideWorkHours',
      startedAt: null,
      dispatchedAt: null
    })
    expect(store.listAutomations()[0].lastRunAt).toBe(OFF_DUTY)
  })
})
