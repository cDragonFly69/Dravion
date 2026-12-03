import type { AgentSessionProviderHandleChain } from '../../../../shared/agent-session/lifecycle/provider-handles/agent-session-provider-handle'
import { agentSessionProviderHandleKey } from '../../../../shared/agent-session/lifecycle/provider-handles/agent-session-provider-handle-encoding'

/** Only proven forks share history; a replacement or context clear starts another lineage. */
export function codexRouteHistoryLineage(chain: AgentSessionProviderHandleChain): string[] {
  const ids = new Set<string>()
  let parent: string | undefined
  for (const link of chain.toReversed()) {
    if (
      ids.size &&
      !ids.has(link.handle.nativeId) &&
      agentSessionProviderHandleKey(link.handle) !== parent
    ) {
      break
    }
    ids.add(link.handle.nativeId)
    if (link.origin === 'forked') {
      parent = link.forkedFromKey
    }
    if (link.origin === 'created' || link.origin === 'adopted') {
      break
    }
  }
  return [...ids]
}
