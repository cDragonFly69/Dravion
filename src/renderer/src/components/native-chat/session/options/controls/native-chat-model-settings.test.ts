import { describe, expect, it } from 'vitest'
import type { SessionOptionDescriptor } from '../../../../../../../shared/native-chat/input/native-chat-session-options'
import { nativeChatModelSettings, routedReasoningChoices } from './native-chat-model-settings'

const nativeModel: SessionOptionDescriptor = {
  id: 'model',
  label: 'Model',
  category: 'model',
  transport: 'agent-session',
  valueSource: 'applied',
  settable: true,
  kind: {
    type: 'select',
    currentValue: 'custom-unlisted-model',
    choices: [{ value: 'custom-unlisted-model', label: 'Custom Model' }]
  }
}

describe('routedReasoningChoices', () => {
  it('returns fallback reasoning levels when an API provider catalog is unreachable', () => {
    const choices = routedReasoningChoices(
      'custom-unlisted-model',
      undefined,
      nativeModel,
      undefined,
      false,
      true
    )
    expect(choices.map((choice) => choice.value)).toEqual(['low', 'medium', 'high', 'xhigh', 'max'])
  })

  it('returns fallback reasoning levels when an API provider model omits explicit reasoning metadata', () => {
    const choices = routedReasoningChoices(
      'custom-gateway-model',
      { id: 'custom-gateway-model', label: 'Custom Gateway', reasoningLevels: [] },
      nativeModel,
      undefined,
      false,
      false
    )
    expect(choices.map((choice) => choice.value)).toEqual(['low', 'medium', 'high', 'xhigh', 'max'])
  })

  it('respects explicit reasoningUnavailable even when catalog fallback is enabled', () => {
    const choices = routedReasoningChoices(
      'custom-unlisted-model',
      {
        id: 'custom-unlisted-model',
        label: 'Custom Model',
        reasoningLevels: [],
        reasoningUnavailable: true
      },
      nativeModel,
      undefined,
      false,
      true
    )
    expect(choices).toEqual([])
  })
})

describe('nativeChatModelSettings', () => {
  it('detects thought_level options even when their id is not literally effort', () => {
    const acpEffort: SessionOptionDescriptor = {
      id: 'reasoning_effort',
      label: 'Reasoning Effort',
      category: 'thought_level',
      transport: 'agent-session',
      valueSource: 'applied',
      settable: true,
      kind: {
        type: 'select',
        currentValue: 'high',
        choices: [
          { value: 'low', label: 'Low' },
          { value: 'medium', label: 'Medium' },
          { value: 'high', label: 'High' }
        ]
      }
    }
    const result = nativeChatModelSettings(
      nativeModel,
      [nativeModel, acpEffort],
      null,
      undefined,
      true,
      ((_key: string, fallback?: string) => fallback ?? '') as never
    )
    expect(result.effort?.id).toBe('reasoning_effort')
    expect(result.effortLabel).toBe('High')
  })
})
