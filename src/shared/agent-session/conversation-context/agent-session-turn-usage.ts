import type { AgentSessionTokenUsage } from './agent-session-context-usage'
import type { AgentJournalRenderItem } from '../journal/agent-session-journal-types'
import { isRootAgentJournalItem } from '../journal/agent-session-journal-producer'

export type AgentSessionTurnUsage = {
  /** A resumed stream may only report its latest request, not the whole turn. */
  scope: 'turn' | 'last-request'
  tokens: AgentSessionTokenUsage
  model?: string
  provider?: string
}

export function totalUsageTokens(usage: AgentSessionTokenUsage): number {
  return (
    usage.inputTokens +
    usage.cacheCreationInputTokens +
    usage.cacheReadInputTokens +
    usage.outputTokens
  )
}

/** Exact journal ownership, never the currently selected model or the newest session reading. */
export function agentJournalMessageUsage(
  items: readonly AgentJournalRenderItem[]
): ReadonlyMap<string, AgentSessionTurnUsage> {
  const turns = new Map<string, AgentSessionTurnUsage>()
  for (const item of items) {
    if (item.body.kind === 'turn' && item.body.tokenUsage && isRootAgentJournalItem(item)) {
      turns.set(item.itemId, item.body.tokenUsage)
    }
  }
  const messages = new Map<string, AgentSessionTurnUsage>()
  for (const item of items) {
    if (
      item.body.kind !== 'message' ||
      item.body.role !== 'assistant' ||
      !isRootAgentJournalItem(item)
    ) {
      continue
    }
    const usage = item.turnScope?.kind === 'turn' ? turns.get(item.turnScope.turnItemId) : undefined
    if (usage) {
      messages.set(item.itemId, usage)
    }
  }
  return messages
}
