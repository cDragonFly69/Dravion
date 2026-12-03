import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import type {
  AgentSessionHistoryPage,
  AgentSessionHistoryResult
} from '../../../../src/shared/agent-session/agent-session-wire'
import type { CcSwitchRoute } from '../../../../src/shared/cc-switch/cc-switch-types'
import type {
  RuntimeMobileSessionAgentTab,
  RuntimeMobileSessionSnapshotTab
} from '../../../../src/shared/remote-runtime/session-graph/runtime-mobile-session-tab-contracts'
import {
  createStructuredAgentSessionOperationId,
  structuredAgentSessionCreateFingerprint,
  structuredAgentSessionPayloadFingerprint
} from '../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation'

export const HISTORY_PROMPT =
  'Synthetic picker history. Reply from the local fixture, then wait for Stop.'
export const ORIGINAL_DRAFT = 'Original Codex draft must stay here; do not send it.'
export type PickerTab = RuntimeMobileSessionAgentTab
type Rpc = <T>(method: string, params?: unknown) => Promise<T>
type Tabs = { snapshots: { worktree: string; tabs: RuntimeMobileSessionSnapshotTab[] }[] }
type Options = { current: { model?: string; effort?: string }; sessionNeverStarted?: boolean }
type ProviderReport = {
  env: Record<string, string>
  methods?: string[]
  turnInputs?: unknown[]
  userMessages?: unknown[]
  approvalResponses?: unknown[]
}

function mutation(
  sessionId: string,
  method: string,
  fields: Record<string, unknown>,
  fence: number | null
) {
  return {
    sessionId,
    expectedRuntimeFence: fence,
    clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
    payloadFingerprint: structuredAgentSessionPayloadFingerprint({ sessionId, method, fields })
  }
}

export function readPickerProviderReports(directory: string) {
  return readdirSync(directory)
    .filter((file) => file.endsWith('.json'))
    .map((file) => {
      const report: ProviderReport = JSON.parse(readFileSync(path.join(directory, file), 'utf8'))
      return {
        file,
        sessionId: report.env.ORCA_AGENT_SESSION_ID ?? null,
        methods: report.methods ?? [],
        turnInputs: report.turnInputs ?? [],
        userMessages: report.userMessages ?? [],
        approvalResponses: report.approvalResponses ?? []
      }
    })
}

export function messageHistory(history: AgentSessionHistoryPage) {
  return history.items
    .filter((item) => item.body.kind === 'message')
    .map((item) => ({
      itemId: item.itemId,
      body: item.body
    }))
}

export async function createPickerRuntime(page: Page, temporary: string, evidence: string) {
  const rpc: Rpc = async <T>(method: string, params?: unknown): Promise<T> => {
    const response = await page.evaluate(
      ({ method, params }) =>
        window.api.runtime.call({ method, ...(params === undefined ? {} : { params }) }),
      { method, params }
    )
    assert.equal(response.ok, true, `RPC ${method}: ${JSON.stringify(response)}`)
    if (!response.ok) {
      throw new Error(`RPC ${method} failed`)
    }
    return response.result as T
  }
  const history = async (sessionId: string) => {
    const response = await rpc<AgentSessionHistoryResult>('agentSession.history', {
      sessionId,
      direction: 'tail',
      limit: 100
    })
    assert.equal(response.ok, true, `History reset: ${sessionId}`)
    assert.equal(response.page.hasOlder, false)
    assert.equal(response.page.hasNewer, false)
    return response.page
  }
  const selection = (sessionId: string) =>
    page.evaluate((id) => {
      if (!window.api.ccSwitch) {
        throw new Error('Production CC Switch API is unavailable')
      }
      return window.api.ccSwitch.selection(id)
    }, sessionId)
  const project = path.join(temporary, 'picker-fixture-project')
  mkdirSync(project)
  writeFileSync(path.join(project, 'README.md'), '# Synthetic model picker verification\n')
  await rpc('repo.add', { path: project, kind: 'folder' })
  const worktrees = await rpc<{ worktrees: { path: string; id: string }[] }>('worktree.list', {})
  const workspace = worktrees.worktrees.find((item) => item.path === project)?.id
  assert.ok(workspace, 'Temporary folder workspace must be registered')
  const tabs = async () => {
    const inventory = await rpc<Tabs>('session.tabs.listAll')
    return inventory.snapshots
      .filter((snapshot) => snapshot.worktree === workspace)
      .flatMap((snapshot) => snapshot.tabs)
      .filter((tab): tab is PickerTab => tab.type === 'agent-session')
  }
  const pane = (tab: PickerTab) =>
    page.locator(`[data-structured-agent-session-overlay-tab-id="${tab.id}"]`)
  const editor = (tab: PickerTab) => pane(tab).locator('[data-native-chat-prompt-editor="true"]')
  const activate = async (tab: PickerTab) => {
    await page.locator(`[data-tab-id="${tab.id}"]`).click()
    await expect(editor(tab)).toBeVisible()
  }
  const openModels = async (tab: PickerTab) => {
    if (await page.getByRole('dialog').count()) {
      await page.keyboard.press('Escape')
    }
    await pane(tab).getByRole('button', { name: /^模型/ }).click()
    await expect(
      page.getByRole('dialog').getByRole('group', { name: 'API 供应商与订阅账号', exact: true })
    ).toBeVisible()
  }
  const shot = async (name: string) => {
    const destination = path.join(evidence, `${name}.png`)
    assert.equal(existsSync(destination), false, `Refusing to overwrite ${destination}`)
    await page.screenshot({ path: destination, animations: 'disabled' })
  }
  const assertEmptyRoute = async (tab: PickerTab, route: CcSwitchRoute) => {
    const firstSelection = await selection(tab.sessionId)
    assert.deepEqual(firstSelection.route, route)
    const firstOptions = await rpc<Options>('agentSession.options', { sessionId: tab.sessionId })
    assert.equal(firstOptions.current.model, route.model)
    assert.equal(firstOptions.sessionNeverStarted, true)
    const firstHistory = await history(tab.sessionId)
    assert.deepEqual(messageHistory(firstHistory), [])
    assert.equal(firstHistory.latestTurn ?? null, null)
    assert.deepEqual(firstHistory.submissions, [])
    assert.equal(firstHistory.working, false)
    await expect(editor(tab)).toBeEmpty()
    return { selection: firstSelection, options: firstOptions, history: firstHistory }
  }
  await page.reload()
  await page
    .locator('[data-worktree-id]')
    .filter({ hasText: 'picker-fixture-project' })
    .first()
    .click()
  return {
    rpc,
    history,
    selection,
    workspace,
    tabs,
    pane,
    editor,
    activate,
    openModels,
    shot,
    assertEmptyRoute
  }
}

export type PickerRuntime = Awaited<ReturnType<typeof createPickerRuntime>>

export async function createPickerNativeHistory(runtime: PickerRuntime) {
  const { rpc, workspace, tabs, activate, editor, pane, history, selection } = runtime
  const sessionId = randomUUID()
  const created = await rpc<{ ok: boolean; value: { fence: number } }>('agentSession.create', {
    worktree: workspace,
    agent: 'codex',
    envelope: {
      sessionId,
      expectedRuntimeFence: null,
      clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
      payloadFingerprint: structuredAgentSessionCreateFingerprint({
        sessionId,
        worktree: workspace,
        agent: 'codex'
      })
    }
  })
  assert.equal(created.ok, true)
  await expect
    .poll(async () => (await tabs()).filter((tab) => tab.sessionId === sessionId).length)
    .toBe(1)
  const tab = (await tabs()).find((item) => item.sessionId === sessionId)!
  await activate(tab)
  await editor(tab).fill(HISTORY_PROMPT)
  await pane(tab).getByRole('button', { name: '发送', exact: true }).click()
  await expect
    .poll(
      async () => {
        const frame = await history(sessionId)
        return (
          JSON.stringify(messageHistory(frame)).includes('Guest codex reply.') &&
          frame.items.some((item) => item.body.kind === 'approval')
        )
      },
      { timeout: 45_000 }
    )
    .toBe(true)
  const runningHistory = await history(sessionId)
  const approval = runningHistory.items.find((item) => item.body.kind === 'approval')!
  const answer = {
    itemId: approval.itemId,
    expectedRevision: approval.revision,
    optionId: 'accept'
  }
  const fence = runningHistory.fence ?? created.value.fence
  const responded = await rpc<{ ok: boolean }>('agentSession.respondToApproval', {
    ...answer,
    envelope: mutation(sessionId, 'agentSession.respondTo:approval', answer, fence)
  })
  assert.equal(responded.ok, true)
  const stopped = await rpc<{ ok: boolean }>('agentSession.cancel', {
    envelope: mutation(sessionId, 'agentSession.cancel', {}, fence)
  })
  assert.equal(stopped.ok, true)
  await expect.poll(async () => (await history(sessionId)).working).toBe(false)
  await expect.poll(async () => (await selection(sessionId)).canChange).toBe(true)
  const originalSelection = await selection(sessionId)
  const originalOptions = await rpc<Options>('agentSession.options', { sessionId })
  assert.equal(originalSelection.route, null)
  assert.equal(originalOptions.current.model, 'lane-model')
  const originalHistory = messageHistory(await history(sessionId))
  assert.ok(JSON.stringify(originalHistory).includes(HISTORY_PROMPT))
  assert.ok(JSON.stringify(originalHistory).includes('Guest codex reply.'))
  await editor(tab).fill(ORIGINAL_DRAFT)
  await expect(editor(tab)).toHaveText(ORIGINAL_DRAFT)
  const assertPreserved = async () => {
    await activate(tab)
    assert.deepEqual(messageHistory(await history(sessionId)), originalHistory)
    assert.deepEqual(await selection(sessionId), originalSelection)
    const options = await rpc<Options>('agentSession.options', { sessionId })
    assert.deepEqual(options.current, originalOptions.current)
    await expect(editor(tab)).toHaveText(ORIGINAL_DRAFT)
  }
  return { tab, sessionId, originalHistory, originalSelection, originalOptions, assertPreserved }
}
