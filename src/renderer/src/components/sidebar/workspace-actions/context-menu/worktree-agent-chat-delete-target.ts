import { getStructuredAgentSessionTabsByPaneKey } from '@/components/native-chat/session/status/structured-agent-session-tabs'
import type { TavroChatDeleteTarget } from '@/lib/agent-session/chat-deletion/tavro-chat-delete'
import { isExecutionHostForWorktree } from '@/lib/workspace/ownership/qualified-worktree-execution-owner'
import { structuredAgentSessionOwnerForTab } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { getRuntimeEnvironmentRevision } from '@/runtime/rpc/environment-revisions/runtime-environment-revision'
import type { AppState } from '@/store/types'
import { parseRoutableExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import type { Worktree } from '../../../../../../shared/worktree/types'

export function worktreeAgentChatDeleteTarget(
  state: AppState,
  worktree: Worktree,
  paneKey: string
): TavroChatDeleteTarget | null {
  // A child activates its parent pane, but only the clicked row's own key can name a chat.
  const tab = getStructuredAgentSessionTabsByPaneKey(state.unifiedTabsByWorktree[worktree.id]).get(
    paneKey
  )
  if (!tab || tab.worktreeId !== worktree.id) {
    return null
  }
  const host = parseRoutableExecutionHostId(structuredAgentSessionOwnerForTab(state, tab))
  if (
    !host ||
    host.kind === 'ssh' ||
    (worktree.hostId && !isExecutionHostForWorktree(state, worktree.id, worktree.hostId, host.id))
  ) {
    return null
  }
  const pairingRevision =
    host.kind === 'runtime' ? getRuntimeEnvironmentRevision(host.environmentId) : undefined
  if (host.kind === 'runtime' && pairingRevision === undefined) {
    return null
  }
  return {
    sessionId: tab.entityId,
    hostId: host.id,
    pairingRevision
  }
}
