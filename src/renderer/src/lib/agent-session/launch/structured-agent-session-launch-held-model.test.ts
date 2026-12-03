// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createNonSecureContextUuid } from '../../../../../shared/identifiers/non-secure-context-uuid'
import {
  cleanupCreateMessageFixture,
  created,
  createParams,
  deferred,
  mocks,
  resetCreateMessageFixture
} from './structured-agent-session-launch-create-message.test-fixture'
import { startStructuredAgentLaunch } from './structured-agent-session-launch'
import { holdStructuredAgentSessionLaunchOption } from './structured-agent-session-launch-options'

let restore: () => void
beforeEach(() => {
  restore = resetCreateMessageFixture()
})
afterEach(() => cleanupCreateMessageFixture(restore))

it.each([
  ['model', 'gpt-6.1-sol', 'replace-model-selection'],
  ['effort', 'high', undefined]
] as const)(
  'carries a deferred %s click through the actual create request',
  async (key, value, optionsMode) => {
    const gate = deferred<boolean>()
    mocks.call.mockImplementation(async (_target, method) => {
      if (method === 'agentSession.create') {
        return created()
      }
      throw new Error(`Unexpected host call: ${method}`)
    })
    const launch = startStructuredAgentLaunch('workspace-1', 'codex', {
      requestId: createNonSecureContextUuid(),
      executionHostId: 'local',
      createAfter: gate.promise
    })
    mocks.inventory.mockResolvedValue([
      { worktree: 'workspace-1', tabs: [{ type: 'agent-session', sessionId: launch.sessionId }] }
    ])
    const picked = holdStructuredAgentSessionLaunchOption(launch.sessionId, key, value)
    expect(picked).not.toBeNull()
    gate.resolve(true)
    await launch.launchResult
    expect(await picked).toMatchObject({ kind: 'accepted' })
    expect(createParams().options?.[key]).toBe(value)
    expect(createParams().optionsMode).toBe(optionsMode)
  }
)
