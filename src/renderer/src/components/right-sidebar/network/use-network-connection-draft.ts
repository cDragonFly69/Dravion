import { useCallback, useMemo } from 'react'
import { isStructuredTab } from '../../../../../shared/agent-session/view/structured-agent-session-tab'
import type { AgentMessageTarget } from '@/lib/agent-session/messaging/agent-message-target'
import { workspaceChatTargetFor } from '@/components/native-chat/selection-quotes/native-chat-workspace-selection'
import { appendNativeChatDraftCache } from '@/components/native-chat/drafts/native-chat-draft-views'
import { requestNativeChatComposerFocus } from '@/components/native-chat/composer/focus/native-chat-composer-focus-intent'
import type { NetworkConnectionDraft } from '@/components/settings/advanced/network/NetworkConnectionRow'
import { useAppStore } from '@/store'

export function useNetworkConnectionDraft(): NetworkConnectionDraft | undefined {
  const worktreeId = useAppStore((state) => state.activeWorktreeId)
  const tab = useAppStore((state) => (worktreeId ? state.getActiveTab(worktreeId) : null))
  const chatLeafId = useAppStore((state) =>
    tab?.contentType === 'terminal'
      ? state.terminalLayoutsByTabId[tab.entityId]?.chatLeafId
      : undefined
  )
  const target = useMemo<AgentMessageTarget | undefined>(() => {
    if (tab && isStructuredTab(tab)) {
      return { kind: 'structured-session', sessionId: tab.entityId }
    }
    if (tab?.contentType === 'terminal' && tab.viewMode === 'chat' && chatLeafId) {
      return { kind: 'terminal', tabId: tab.entityId, leafId: chatLeafId }
    }
    return undefined
  }, [tab, chatLeafId])
  const addDraft = useCallback(
    (prompt: string): boolean => {
      const state = useAppStore.getState()
      if (
        !worktreeId ||
        !target ||
        state.activeWorktreeId !== worktreeId ||
        state.getActiveTab(worktreeId)?.id !== tab?.id
      ) {
        return false
      }
      const chat = workspaceChatTargetFor(state, worktreeId, target)
      if (!chat || !appendNativeChatDraftCache(chat.scopeKey, prompt)) {
        return false
      }
      requestNativeChatComposerFocus(chat.chatLeafId ? chat.tab.entityId : chat.tab.id, {
        revealDraft: true
      })
      return true
    },
    [worktreeId, target, tab?.id]
  )
  return worktreeId && target ? addDraft : undefined
}
