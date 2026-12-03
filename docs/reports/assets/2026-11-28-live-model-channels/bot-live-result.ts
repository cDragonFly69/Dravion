import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import type { AgentSessionHistoryPage } from '../../../../src/shared/agent-session/agent-session-wire'
import type { Bot } from '../../../../src/shared/bot-types'
import { compareAgentJournalItems } from '../../../../src/shared/agent-session/journal/agent-session-journal-position'
import { isRootAgentJournalItem } from '../../../../src/shared/agent-session/journal/agent-session-journal-producer'
import {
  createStructuredAgentSessionOperationId,
  structuredAgentSessionPayloadFingerprint
} from '../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation'
import { readAgentJournalTurnOutcome } from '../../../../src/shared/agent-session/lifecycle/records/agent-session-turn-record'
import {
  latestStructuredAgentSessionFailure,
  latestStructuredAgentSessionUserItem,
  structuredAgentSessionTurnAssistantMessage
} from '../../../../src/shared/agent-session/requests/structured-agent-session-latest-request'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown'
import { check, failureCode, hash, sourceDatabase, type Rpc } from './bot-live-catalog'

const TURN_TIMEOUT_MS = 55_000
const HISTORY_LIMIT = 200
const POLL_MS = 300
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
function visibleChallenge(text: string, marker: string): boolean {
  // The answer artifact accepts only the requested short text, never an unrelated model response.
  return new RegExp(
    `^\\s*${marker}[\\s，,：:。.!！;；\\x60*]*2\\s*\\+\\s*3\\s*=\\s*5[\\s。.!！;；\\x60*]*$`
  ).test(text)
}

export async function readHistory(rpc: Rpc, sessionId: string): Promise<AgentSessionHistoryPage> {
  const history = await rpc<{ ok: boolean; page?: AgentSessionHistoryPage }>(
    'agentSession.history',
    { sessionId, direction: 'tail', limit: HISTORY_LIMIT }
  )
  check(history.ok && history.page, 'Session history was unavailable or reset')
  return history.page
}

export async function verifyBotAnswer(
  page: Page,
  rpc: Rpc,
  sessionId: string,
  marker: string,
  screenshotPath: string,
  apiKey: string,
  record: Record<string, unknown>
): Promise<void> {
  let frame = await readHistory(rpc, sessionId)
  const sentAt = Date.now()
  while (Date.now() - sentAt < TURN_TIMEOUT_MS) {
    frame = await readHistory(rpc, sessionId)
    if (
      !frame.working &&
      (frame.latestTurn?.turn.state === 'completed' ||
        frame.submissions.some((submission) => submission.dispatchState === 'rejected'))
    ) {
      break
    }
    await pause(POLL_MS)
  }
  record.elapsedMs = Date.now() - sentAt
  check(
    !frame.hasOlder && !frame.hasNewer && !frame.items.some((item) => item.shortened),
    'Short conversation history was incomplete'
  )
  const items = [...frame.items].sort(compareAgentJournalItems)
  const latest = frame.latestTurn
  const userItem = latestStructuredAgentSessionUserItem(items)
  const answer = latest ? structuredAgentSessionTurnAssistantMessage(items, latest.itemId) : ''
  const failure = latestStructuredAgentSessionFailure(items, frame.submissions)
  record.userMessageVerified = Boolean(userItem && JSON.stringify(userItem.body).includes(marker))
  record.turnState = latest?.turn.state ?? null
  record.outcome = readAgentJournalTurnOutcome(latest?.turn)
  record.working = frame.working
  record.failureKind = failure?.kind ?? null
  record.challengePassed = answer.includes(marker) && /2\s*\+\s*3\s*=\s*5/.test(answer)
  record.status =
    latest?.turn.state === 'completed' &&
    !frame.working &&
    record.outcome === 'success' &&
    record.userMessageVerified &&
    record.challengePassed
      ? 'passed'
      : latest?.turn.state === 'completed' || failure
        ? 'failed'
        : 'timeout'
  if (record.status === 'passed') {
    const answerItem = items.findLast(
      (item) =>
        item.body.kind === 'message' &&
        item.body.role === 'assistant' &&
        isRootAgentJournalItem(item) &&
        item.turnScope?.kind === 'turn' &&
        item.turnScope.turnItemId === latest?.itemId
    )
    check(answerItem, 'Current turn has no root assistant answer')
    const rows = page.locator('[data-native-chat-message-id]')
    const rowIndex = (
      await rows.evaluateAll((elements) =>
        elements.map((element) => element.getAttribute('data-native-chat-message-id'))
      )
    ).indexOf(answerItem.itemId)
    check(rowIndex !== -1, 'Current assistant answer has no rendered row')
    const row = rows.nth(rowIndex)
    await expect(row).toBeVisible()
    const visible = await row.innerText()
    check(
      visible.includes(marker) && /2\s*\+\s*3\s*=\s*5/.test(visible),
      'Rendered assistant row does not contain the challenge answer'
    )
    check(
      visibleChallenge(answer, marker) && !visible.includes(apiKey),
      'Answer artifact rejected content outside the short challenge whitelist'
    )
    record.visibleAnswer = answer.trim()
    record.answerVisible = true
    await row.screenshot({ path: screenshotPath, animations: 'disabled' })
    record.answerScreenshot = path.basename(screenshotPath)
  }
}

export async function finishBotRun({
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
}: {
  record: Record<string, unknown>
  rpc?: Rpc
  sessionId?: string
  botId?: string
  app?: ElectronApplication
  processHandle?: ReturnType<ElectronApplication['process']>
  profile: string
  temporary: string
  sourceBefore: string
  resultPath: string
}): Promise<void> {
  let frame: AgentSessionHistoryPage
  if (rpc && sessionId && record.requestSent) {
    try {
      frame = await readHistory(rpc, sessionId)
      if (frame.working) {
        const cancelled = await rpc<{ ok: boolean }>('agentSession.cancel', {
          envelope: {
            sessionId,
            expectedRuntimeFence: frame.fence,
            clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
            payloadFingerprint: structuredAgentSessionPayloadFingerprint({
              method: 'agentSession.cancel',
              sessionId,
              fields: {}
            })
          }
        })
        check(cancelled.ok, 'Bot session cancellation was refused')
        record.cancelled = true
      }
    } catch (error) {
      record.cancelError = failureCode(error)
    }
  }
  if (rpc && botId) {
    try {
      const deleted = await rpc<{ deleted: boolean }>('bots.delete', {
        botId,
        deleteFolder: true
      })
      const remaining = await rpc<{ bots: Bot[] }>('bots.list')
      record.botDeleted = deleted.deleted && !remaining.bots.some((bot) => bot.id === botId)
      check(record.botDeleted, 'Bot deletion was not confirmed')
    } catch (error) {
      record.botCleanupError = failureCode(error)
    }
  }
  try {
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile })
    }
  } catch (error) {
    record.appCleanupError = failureCode(error)
  }
  record.processExited =
    !processHandle || processHandle.exitCode !== null || processHandle.signalCode !== null
  if (record.processExited) {
    try {
      rmSync(temporary, { recursive: true, force: true })
    } catch (error) {
      record.profileCleanupError = failureCode(error)
    }
  }
  record.profileRemoved = !existsSync(temporary)
  record.sourceDatabaseUnchanged =
    existsSync(sourceDatabase) && sourceBefore === hash(readFileSync(sourceDatabase))
  record.finishedAt = new Date().toISOString()
  if (
    !record.processExited ||
    !record.profileRemoved ||
    !record.sourceDatabaseUnchanged ||
    (botId && !record.botDeleted)
  ) {
    record.status = 'failed'
  }
  writeFileSync(resultPath, `${JSON.stringify(record, null, 2)}\n`, { flag: 'wx' })
  console.log(
    JSON.stringify({
      runName: record.runName,
      status: record.status,
      requestSent: record.requestSent,
      botDeleted: record.botDeleted,
      processExited: record.processExited,
      profileRemoved: record.profileRemoved,
      sourceDatabaseUnchanged: record.sourceDatabaseUnchanged
    })
  )
  if (record.status !== 'passed') {
    process.exitCode = 1
  }
}
