import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { expect, type Page } from '@stablyai/playwright-test'
import type { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime'
import {
  createStructuredAgentSessionOperationId,
  structuredAgentSessionCreateFingerprint
} from '../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation'

export function routingProviderId(page: Page, name: string) {
  return page.evaluate(async (name) => {
    const provider = (await window.api.ccSwitch.list('codex')).find((entry) => entry.name === name)
    if (!provider) {
      throw new Error(`Missing fixture provider: ${name}`)
    }
    return provider.id
  }, name)
}

export async function createRoutingChat(
  runtime: Awaited<ReturnType<typeof createCodeThemeRuntime>>,
  agent: 'codex' | 'claude' = 'codex'
) {
  const sessionId = randomUUID()
  const created = await runtime.rpc<{ ok: boolean }>('agentSession.create', {
    worktree: runtime.workspace,
    agent,
    envelope: {
      sessionId,
      expectedRuntimeFence: null,
      clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
      payloadFingerprint: structuredAgentSessionCreateFingerprint({
        sessionId,
        worktree: runtime.workspace,
        agent
      })
    }
  })
  assert.equal(created.ok, true)
  await expect
    .poll(async () => (await runtime.tabs()).some((tab) => tab.sessionId === sessionId))
    .toBe(true)
  return (await runtime.tabs()).find((tab) => tab.sessionId === sessionId)!
}
