import { expect, test } from 'vitest'
import { agentJournalMessageUsage, totalUsageTokens } from './agent-session-turn-usage'
import { AgentJournalItemBodySchema } from '../journal/agent-session-journal-schemas'
import type { AgentJournalRenderItem } from '../journal/agent-session-journal-types'

test('persisted usage follows exact turn ownership across later turns and excludes subagents', () => {
  const tokenUsage = {
    scope: 'turn' as const,
    model: 'original-model',
    provider: 'original-provider',
    tokens: {
      inputTokens: 20,
      cacheReadInputTokens: 80,
      cacheCreationInputTokens: 0,
      outputTokens: 5
    }
  }
  const turn: AgentJournalRenderItem = {
    itemId: 'turn-a',
    revision: 2,
    sequence: 1,
    observedAt: 1,
    body: { kind: 'turn', turnId: 'a', state: 'completed', tokenUsage }
  }
  const message: AgentJournalRenderItem = {
    itemId: 'reply-a',
    revision: 1,
    sequence: 2,
    observedAt: 2,
    body: { kind: 'message', role: 'assistant', blocks: [{ type: 'text', text: 'answer' }] },
    turnScope: { kind: 'turn', turnItemId: 'turn-a' }
  }
  const saved: AgentJournalRenderItem[] = JSON.parse(JSON.stringify([turn, message]))
  expect(AgentJournalItemBodySchema.validate(saved[0]!.body)).toBe(true)
  const usage = agentJournalMessageUsage([
    ...saved,
    {
      ...turn,
      itemId: 'turn-b',
      body: {
        kind: 'turn',
        turnId: 'b',
        state: 'completed',
        tokenUsage: { ...tokenUsage, model: 'later-model' }
      }
    },
    { ...message, itemId: 'child', agentId: 'child' },
    { ...message, itemId: 'unknown', turnScope: { kind: 'unknown' } }
  ])
  expect([...usage]).toEqual([['reply-a', tokenUsage]])
  expect(totalUsageTokens(tokenUsage.tokens)).toBe(105)
})
