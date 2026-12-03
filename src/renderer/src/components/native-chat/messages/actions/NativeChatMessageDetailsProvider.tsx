import { useMemo } from 'react'
import type { AgentJournalRenderItem } from '../../../../../../shared/agent-session/journal/agent-session-journal-types'
import { agentJournalMessageUsage } from '../../../../../../shared/agent-session/conversation-context/agent-session-turn-usage'
import { NativeChatMessageDetailsContext } from './native-chat-message-details-context'
import type { NativeChatComposerHandle } from '../../composer/native-chat-composer-types'
import { formatNativeChatQuote } from '../../../../../../shared/native-chat/input/quotes/native-chat-quote-selection'

export function NativeChatMessageDetailsProvider({
  items,
  composerRef,
  children
}: {
  items: readonly AgentJournalRenderItem[]
  composerRef: React.RefObject<NativeChatComposerHandle | null>
  children: React.ReactNode
}): React.JSX.Element {
  const value = useMemo(
    () => ({
      usage: agentJournalMessageUsage(items),
      reply: (text: string) => composerRef.current?.appendText(formatNativeChatQuote(text))
    }),
    [items, composerRef]
  )
  return (
    <NativeChatMessageDetailsContext.Provider value={value}>
      {children}
    </NativeChatMessageDetailsContext.Provider>
  )
}
