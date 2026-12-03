// A bot's own chats hold orchestration mail while paused or outside working hours.
import type { Bot } from '../../shared/bot-types'
import { botWorkingNow } from '../../shared/bots/bot-work-hours'
import { botOfHomeWorkspace } from '../../shared/bots/bot-homes'
import { getStructuredAgentSessionHost } from '../native-chat/agent-session-wire/host/structured-agent-session-registry'
import { readAgentSessionRecordStore } from '../runtime/orchestration/addressing/session-lineage/structured-session-lineage'
import type { OrchestrationDb } from '../runtime/orchestration/db/orchestration-db'
import type { BotController } from './bot-controller'
import { isBotOwnChat } from './bot-own-chat'
import { botOfSession } from './bot-session-tabs'

type BotMailRuntime = {
  bots: Pick<BotController, 'list'>
  getOrchestrationDb: () => OrchestrationDb
}

/** Mail waits unread while the bot is paused or off duty; its running workers keep taking theirs. */
export function botChatHoldsMail(runtime: BotMailRuntime, sessionId: string): boolean {
  const bot = botOfSession(runtime.bots, sessionId)
  if (!bot || (!bot.paused && botWorkingNow(bot))) {
    return false
  }
  const store = readAgentSessionRecordStore()
  const record = store?.getRecord(sessionId)
  return Boolean(store && record && isBotOwnChat(record, runtime.getOrchestrationDb(), store))
}

/** On startup and a held-to-working edge, the existing tick redrives durable mail. */
export function botWorkHoursMailTick(
  runtime: BotMailRuntime,
  release: (bot: Bot) => void
): (now: number) => void {
  const working = new Set<string>()
  return (now) => {
    const bots = runtime.bots.list()
    for (const bot of bots) {
      if (bot.paused || !botWorkingNow(bot, now)) {
        working.delete(bot.id)
      } else if (!working.has(bot.id)) {
        release(bot)
        working.add(bot.id)
      }
    }
    for (const id of working) {
      if (!bots.some((bot) => bot.id === id)) {
        working.delete(id)
      }
    }
  }
}

/** On resume a bot's chats take the mail they held as after any busy period: each gets its idle
 *  edge's redrive, and its queue looks again at the cards it walked past. */
export function releaseHeldBotMail(
  runtime: BotMailRuntime & { redriveStructuredSessionMail: (sessionId: string) => void },
  bot: Pick<Bot, 'id'>
): void {
  const store = readAgentSessionRecordStore()
  if (!store) {
    return
  }
  const bots = runtime.bots.list()
  const db = runtime.getOrchestrationDb()
  for (const record of store.listRecords()) {
    if (
      botOfHomeWorkspace(bots, record.location.workspaceId)?.id === bot.id &&
      isBotOwnChat(record, db, store)
    ) {
      runtime.redriveStructuredSessionMail(record.sessionId)
      getStructuredAgentSessionHost()?.wakeQueuedMessages(record.sessionId)
    }
  }
}
