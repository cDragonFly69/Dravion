import type { Bot } from '../../shared/bot-types'
import type { AgentJournalMessageItem } from '../../shared/agent-session/journal/agent-session-journal-types'
import { agentSessionSendBodyFingerprint } from '../../shared/agent-session/requests/structured-agent-session-send-mutation'
import {
  assertBotAutomationWorkHours,
  BotAutomationDeferredError
} from '../automations/bot-automation-work-hours'
import { chatIsIdle } from '../external-conversations/external-conversation-chat'
import { mintAgentSessionOperationId } from '../runtime/orchestration/mailbox/structured-pointer/structured-pointer-operation-id'
import {
  sendAgentTurn,
  type StructuredAgentTurnHost,
  type StructuredSessionTurnOutcome
} from '../runtime/orchestration/turn-delivery/send-agent-turn'
import type { BotChatHost, BotRunFields } from './bot-chat-session'

export async function deliverBotChatTurn(input: {
  host: BotChatHost
  turnHost: StructuredAgentTurnHost
  bot: () => Bot
  botId: string
  sessionId: string
  body: AgentJournalMessageItem
  fromPerson: boolean
  run?: BotRunFields
}): Promise<{ sessionId: string; outcome: StructuredSessionTurnOutcome; fingerprint: string }> {
  const { host, turnHost, botId, sessionId, body, fromPerson, run } = input
  let deferred: BotAutomationDeferredError | undefined
  const outcome = await sendAgentTurn({
    kind: 'structured-session',
    host: turnHost,
    sessionId,
    callerKey: `bot-chat:${botId}`,
    turn: {
      body,
      ...(fromPerson && (!run?.automationRun || run.automationRun.trigger === 'manual')
        ? { personsMessage: true }
        : {}),
      ...(run?.automationRun && run.automationRun.trigger !== 'manual'
        ? {
            beforeRun: () => {
              const bot = input.bot()
              try {
                assertBotAutomationWorkHours(bot, run.automationRun!)
                if (!chatIsIdle(host, sessionId)) {
                  throw new BotAutomationDeferredError('botChatBusy', bot.name)
                }
              } catch (error) {
                if (error instanceof BotAutomationDeferredError) {
                  deferred = error
                }
                throw error
              }
            }
          }
        : {}),
      operationId: run?.messageId ?? mintAgentSessionOperationId(Date.now()),
      expectedRuntimeFence: host.deps.store.requireWritableRecord(sessionId).lease.runtimeFence,
      delivery: 'queue'
    }
  })
  if (deferred) {
    throw deferred
  }
  return { sessionId, outcome, fingerprint: agentSessionSendBodyFingerprint(sessionId, body) }
}
