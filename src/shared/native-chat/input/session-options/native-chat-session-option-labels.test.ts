import { describe, expect, it } from 'vitest'
import {
  nativeChatSessionChoiceLabel,
  nativeChatSessionChoiceShortLabel,
  sayNativeChatSessionOptionEnglish
} from './native-chat-session-option-labels'

describe('native-chat-session-option-labels', () => {
  it('formats all reasoning effort levels to canonical English regardless of input casing', () => {
    const cases: [string, string][] = [
      ['none', 'None'],
      ['NONE', 'None'],
      ['off', 'Off'],
      ['Off', 'Off'],
      ['minimal', 'Minimal'],
      ['low', 'Low'],
      ['medium', 'Medium'],
      ['high', 'High'],
      ['xhigh', 'Extra high'],
      ['XHigh', 'Extra high'],
      ['max', 'Max'],
      ['ultra', 'Ultra'],
      ['ultracode', 'Ultracode']
    ]
    for (const [value, expected] of cases) {
      expect(
        nativeChatSessionChoiceLabel(
          { value, label: value },
          sayNativeChatSessionOptionEnglish,
          'effort'
        )
      ).toBe(expected)
    }
  })

  it('formats abbreviated effort labels consistently', () => {
    expect(
      nativeChatSessionChoiceShortLabel(
        { value: 'minimal', label: 'minimal' },
        sayNativeChatSessionOptionEnglish,
        'effort'
      )
    ).toBe('Min')
    expect(
      nativeChatSessionChoiceShortLabel(
        { value: 'medium', label: 'medium' },
        sayNativeChatSessionOptionEnglish,
        'effort'
      )
    ).toBe('Med')
    expect(
      nativeChatSessionChoiceShortLabel(
        { value: 'XHigh', label: 'XHigh' },
        sayNativeChatSessionOptionEnglish,
        'effort'
      )
    ).toBe('XHigh')
  })
})
