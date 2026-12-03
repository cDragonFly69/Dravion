import { createContext } from 'react'
import type { AgentSessionTurnUsage } from '../../../../../../shared/agent-session/conversation-context/agent-session-turn-usage'

export const NativeChatMessageDetailsContext = createContext<{
  usage: ReadonlyMap<string, AgentSessionTurnUsage>
  reply: (text: string) => void
} | null>(null)
