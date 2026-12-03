import { expect, it } from 'vitest'
import { structuredAgentSessionCreateParams } from '../../../../../shared/agent-session/lifecycle/operations/structured-agent-session-create'
import {
  structuredAgentLaunchRecordFor,
  validRecord
} from './structured-agent-session-launch-record'
import type { StructuredAgentSessionLaunchIntent } from './structured-agent-session-launch-intent'

it('persists an empty routed create and rejects restored routes for another agent, source, or host', () => {
  const route = {
    app: 'claude' as const,
    providerId: `ccs-${'a'.repeat(64)}`,
    model: 'custom-model',
    effort: 'high'
  }
  const intent: StructuredAgentSessionLaunchIntent = {
    worktreeId: 'source-workspace',
    sessionId: 'new-model-chat',
    executionHostId: 'local',
    target: { kind: 'local' },
    agent: 'claude',
    explicitLaunchOptions: { model: 'custom-model', effort: 'high' },
    params: structuredAgentSessionCreateParams({
      sessionId: 'new-model-chat',
      worktree: 'id:source-workspace',
      agent: 'claude',
      ccSwitchRoute: route,
      optionsMode: 'replace-model-selection',
      options: { model: 'custom-model', effort: 'high' },
      randomUuid: () => '00000000-0000-0000-0000-000000000001',
      now: 1800000000000
    })
  }
  const persisted = JSON.parse(JSON.stringify(structuredAgentLaunchRecordFor(intent, 'pending')))
  expect(validRecord(persisted)).toBe(true)
  expect(persisted.ccSwitchRoute).toEqual(route)
  expect(persisted.options).toEqual({ model: 'custom-model', effort: 'high' })
  expect(persisted.explicitLaunchOptions).toEqual({ model: 'custom-model', effort: 'high' })
  expect(persisted.payloadFingerprint).toBe(intent.params.envelope.payloadFingerprint)
  expect(persisted.firstMessage).toBeUndefined()
  for (const patch of [
    { agent: 'codex' },
    { executionHostId: 'runtime:paired' },
    { executionHostId: undefined },
    { resumeFrom: { providerSessionId: 'saved-chat' } },
    { forkFrom: { sessionId: 'source', throughItemId: 'turn' } },
    { ccSwitchRoute: { ...route, apiKey: 'untrusted-secret' } }
  ]) {
    expect(validRecord({ ...persisted, ...patch })).toBe(false)
  }
})
