import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import {
  createStructuredAgentSessionOperationId,
  structuredAgentSessionPayloadFingerprint
} from '../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation'
import {
  latestStructuredAgentSessionFailure,
  structuredAgentSessionTurnAssistantMessage
} from '../../../../src/shared/agent-session/requests/structured-agent-session-latest-request'
import { compareAgentJournalItems } from '../../../../src/shared/agent-session/journal/agent-session-journal-position'
import type { AgentSessionHistoryPage } from '../../../../src/shared/agent-session/agent-session-wire'

export async function runLiveChat(
  page: Page,
  rpc: <T>(method: string, params?: unknown) => Promise<T>,
  evidence: string,
  record: Record<string, unknown>,
  sessionId: string,
  agent: string
) {
  await page.keyboard.press('Escape')
  const closeSettings = page.getByRole('button', { name: /关闭设置|Close settings/ })
  if (await closeSettings.count()) {
    await closeSettings.click()
  }
  await rpc('agentSession.reveal', { sessionId })
  await page.locator(`[data-bot-sidebar-chat="${sessionId}"]`).click()
  const marker = `DRAVION_UI_${agent.toUpperCase()}_${randomUUID().slice(0, 8)}`
  const editor = page.locator('[data-native-chat-prompt-editor="true"]').last()
  await expect(editor).toBeVisible()
  await editor.fill(`这是隔离测试。不要调用工具，不读取或修改文件。请只回复：${marker}`)
  await page.getByRole('button', { name: '发送', exact: true }).last().click()
  record.realMessages = Number(record.realMessages) + 1
  let frame,
    answer = '',
    bound = false
  const deadline = Date.now() + 55000
  while (Date.now() < deadline) {
    const history = await rpc<{ ok: boolean; page: AgentSessionHistoryPage }>(
      'agentSession.history',
      {
        sessionId,
        direction: 'tail',
        limit: 200
      }
    )
    assert.equal(history.ok, true)
    frame = history.page
    const question = frame.items.find(
      (item) => item.body?.kind === 'question' && item.body.resolution.state === 'pending'
    )
    if (agent === 'doubao' && question && !bound) {
      const body = question.body
      assert.match(JSON.stringify(body), /测试|test|验收|dravion/i)
      const answers = (body.questions ?? []).map((question) => ({
        questionId: question.id,
        optionIds: question.options
          .filter((option) => option.label.includes('绑定当前对话并发送'))
          .map((option) => option.id)
      }))
      assert.equal(answers.length, 1)
      assert.equal(answers[0].optionIds.length, 1)
      const fields = { itemId: question.itemId, expectedRevision: question.revision, answers }
      const responded = await rpc<{ ok: boolean }>('agentSession.respondToQuestion', {
        ...fields,
        envelope: {
          sessionId,
          expectedRuntimeFence: frame.fence,
          clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
          payloadFingerprint: structuredAgentSessionPayloadFingerprint({
            method: 'agentSession.respondTo:question',
            sessionId,
            fields
          })
        }
      })
      assert.equal(responded.ok, true)
      bound = true
    }
    if (frame.latestTurn) {
      answer = structuredAgentSessionTurnAssistantMessage(
        [...frame.items].sort(compareAgentJournalItems),
        frame.latestTurn.itemId
      )
    }
    if (!frame.working && frame.latestTurn?.turn.state === 'completed') {
      break
    }
    if (
      !frame.working &&
      frame.submissions.some((submission) => submission.dispatchState === 'rejected')
    ) {
      break
    }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  record[`${agent}Live`] = {
    markerMatched: answer.trim() === marker,
    completed: frame?.latestTurn?.turn.state,
    toolCalls: frame?.items.filter((item) => item.body.kind === 'tool-call').length ?? 0,
    bound,
    failure:
      frame &&
      latestStructuredAgentSessionFailure(
        [...frame.items].sort(compareAgentJournalItems),
        frame.submissions
      )
  }
  assert.equal(
    answer.trim(),
    marker,
    `${agent} did not deliver the synthetic reply; ${JSON.stringify(record[`${agent}Live`])}`
  )
  assert.equal(frame?.latestTurn?.turn.state, 'completed')
  assert.equal(frame?.items.filter((item) => item.body.kind === 'tool-call').length, 0)
  await expect(page.getByText(marker, { exact: true }).last()).toBeVisible()
  await page.reload()
  await page.locator(`[data-bot-sidebar-chat="${sessionId}"]`).click()
  await expect(page.getByText(marker, { exact: true }).last()).toBeVisible()
  await page.screenshot({
    path: path.join(evidence, `${agent}-chat-roundtrip.png`),
    animations: 'disabled',
    mask: [page.getByText(/「[^」]+」/)]
  })
  const checks = record.checks as string[]
  checks.push(
    `${agent}: real prompt sent from Dravion, reply journaled, rendered and persisted after reload`
  )
}
