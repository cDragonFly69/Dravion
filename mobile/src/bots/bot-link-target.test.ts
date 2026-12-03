import { describe, expect, it } from 'vitest'
import { parseBotLinkTarget } from './bot-link-target'

describe('mobile bot links', () => {
  it('opens Tavro and legacy Tavro bot links', () => {
    expect(parseBotLinkTarget('tavro://bot/bot_1')).toEqual({ kind: 'bot', botId: 'bot_1' })
    expect(parseBotLinkTarget('orca://bot/bot_1')).toEqual({ kind: 'bot', botId: 'bot_1' })
  })
})
