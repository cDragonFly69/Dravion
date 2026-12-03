import { expect, test } from 'vitest'
import { codexRouteHistoryLineage } from './codex-route-history-lineage'
import { codexProviderHandleLink } from '../acquisition/codex-structured-owner-identity'
import {
  appendAgentSessionProviderHandleLink,
  isAgentSessionProviderHandleChain
} from '../../../../shared/agent-session/lifecycle/provider-handles/agent-session-provider-handle'

test('provider switches preserve fork lineage through multiple resumes and round trips', () => {
  const created = codexProviderHandleLink({
    threadId: 'first',
    resumed: false,
    fence: 1,
    observedAt: 1
  })
  const api = codexProviderHandleLink({
    threadId: 'api',
    origin: 'forked',
    forkedFromThreadId: 'first',
    resumed: false,
    fence: 2,
    observedAt: 2
  })
  const resumed = codexProviderHandleLink({
    threadId: 'api',
    resumed: true,
    fence: 3,
    observedAt: 3
  })
  const subscription = codexProviderHandleLink({
    threadId: 'subscription',
    origin: 'forked',
    forkedFromThreadId: 'api',
    resumed: false,
    fence: 4,
    observedAt: 4
  })
  const chain = [created, api, resumed, subscription].reduce(
    appendAgentSessionProviderHandleLink,
    []
  )
  const restored = JSON.parse(JSON.stringify(chain))
  expect(isAgentSessionProviderHandleChain(restored)).toBe(true)
  expect(codexRouteHistoryLineage(restored)).toEqual(['subscription', 'api', 'first'])
  expect(() =>
    appendAgentSessionProviderHandleLink(
      chain,
      codexProviderHandleLink({
        threadId: 'unrelated',
        origin: 'forked',
        forkedFromThreadId: 'wrong-parent',
        resumed: false,
        fence: 5,
        observedAt: 5
      })
    )
  ).toThrow('agent_session_provider_handle_invalid')
})
