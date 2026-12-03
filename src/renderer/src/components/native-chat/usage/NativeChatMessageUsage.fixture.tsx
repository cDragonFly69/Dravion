import { defineFixture } from '../../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../shared/tavro-profiles/constants'
import { NativeChatMessageUsage } from './NativeChatMessageUsage'
import type { AgentSessionTurnUsage } from '../../../../../shared/agent-session/conversation-context/agent-session-turn-usage'

function readout(usage?: AgentSessionTurnUsage, width = 360) {
  return defineFixture({
    width,
    store: { settings: { ...getDefaultSettings('/fixture'), uiLanguage: 'zh' } },
    render: () => (
      <div className="flex h-80 items-end justify-end bg-background p-4">
        <NativeChatMessageUsage usage={usage} />
      </div>
    ),
    interact: (frame) => {
      frame.querySelector<HTMLButtonElement>('[data-native-chat-message-usage]')?.click()
    }
  })
}

export const turn = readout({
  scope: 'turn',
  model: 'gpt-6.2-astra',
  provider: 'openai',
  tokens: {
    inputTokens: 66768,
    cacheReadInputTokens: 467946,
    cacheCreationInputTokens: 0,
    outputTokens: 3240
  }
})
export const missing = readout()
export const zero = readout({
  scope: 'turn',
  tokens: { inputTokens: 0, cacheReadInputTokens: 0, cacheCreationInputTokens: 0, outputTokens: 0 }
})
export const resumed = readout(
  {
    scope: 'last-request',
    model: 'gpt-6.1-sol',
    provider: 'openai',
    tokens: {
      inputTokens: 1000,
      cacheReadInputTokens: 9000,
      cacheCreationInputTokens: 0,
      outputTokens: 300
    }
  },
  280
)
export const cacheWrite = readout({
  scope: 'turn',
  model: 'claude-opus',
  tokens: {
    inputTokens: 100,
    cacheReadInputTokens: 900,
    cacheCreationInputTokens: 1000,
    outputTokens: 200
  }
})
