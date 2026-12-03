import { useState } from 'react'
import { defineFixture } from '../../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../shared/tavro-profiles/constants'
import type { AskAnswerSelection } from '../../../../../shared/native-chat/input/questions/native-chat-ask-answer'
import { nativeChatAppearanceStyle } from '../appearance/native-chat-appearance-style'
import { NativeChatQuestionCard } from './NativeChatQuestionCard'

function InputQuestion({
  value = 'pipi 配置服务连接失败',
  multiline = false,
  supplementary = false,
  focused = true,
  disabled = false,
  fontSize = 15
}: {
  value?: string
  multiline?: boolean
  supplementary?: boolean
  focused?: boolean
  disabled?: boolean
  fontSize?: number
}) {
  const [answer, setAnswer] = useState<AskAnswerSelection[] | null>(null)
  return (
    <div
      data-native-chat-root="true"
      className="native-chat-appearance bg-chat-canvas p-4"
      style={nativeChatAppearanceStyle({ nativeChatAppearance: { fontSize } })}
    >
      <NativeChatQuestionCard
        prompt={{
          questions: [
            {
              question: '订阅计划页下方显示的完整错误文字是什么？如果是网页端，也请附当前网址。',
              multiSelect: false,
              options: supplementary ? [{ label: '桌面客户端' }, { label: '网页端' }] : []
            }
          ]
        }}
        freeTextInputs={[{ multiline }]}
        draft={{
          selections: [supplementary ? [0, -1] : value ? [-1] : []],
          otherText: [value],
          onChange: () => {}
        }}
        shouldFocus={focused}
        isSubmitting={disabled}
        onAnswer={setAnswer}
        onCancel={() => {}}
      />
      <output hidden data-fixture-answer>
        {answer && JSON.stringify(answer)}
      </output>
    </div>
  )
}

const chineseStore = { settings: { ...getDefaultSettings('/fixture'), uiLanguage: 'zh' as const } }

export const focused = defineFixture({
  width: 860,
  store: chineseStore,
  render: () => <InputQuestion />
})

export const resting = defineFixture({
  width: 860,
  store: chineseStore,
  render: () => <InputQuestion focused={false} />
})

export const empty = defineFixture({
  width: 860,
  store: chineseStore,
  render: () => <InputQuestion value="" />
})

export const wrapped = defineFixture({
  width: 400,
  store: chineseStore,
  render: () => (
    <InputQuestion value="pipi 配置服务连接失败，重新打开订阅计划页后仍然显示相同错误，请检查网络连接后再次尝试。" />
  )
})

export const multiline = defineFixture({
  width: 560,
  store: chineseStore,
  render: () => (
    <InputQuestion multiline value={'pipi 配置服务连接失败\n重新打开后仍显示相同错误。'} />
  )
})

export const note = defineFixture({
  width: 560,
  store: chineseStore,
  render: () => <InputQuestion supplementary />,
  interact: (frame) => frame.querySelector<HTMLTextAreaElement>('textarea')?.focus()
})

export const largeText = defineFixture({
  width: 860,
  store: chineseStore,
  render: () => <InputQuestion fontSize={20} />
})

export const submitting = defineFixture({
  width: 860,
  store: chineseStore,
  render: () => <InputQuestion disabled />
})
