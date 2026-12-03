import { useState } from 'react'
import { defineFixture } from '../../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../shared/tavro-profiles/constants'
import type { AskAnswerSelection } from '../../../../../shared/native-chat/input/questions/native-chat-ask-answer'
import { nativeChatAppearanceStyle } from '../appearance/native-chat-appearance-style'
import { NativeChatQuestionCard } from './NativeChatQuestionCard'

const question = '卡顿主要发生在哪一步？我正在检查提交后的处理链路，也会验证输入时的反馈。'
const options = [
  { label: '点击提交后等几秒才继续' },
  { label: '输入文字或点选方案时就卡顿' },
  { label: '两种情况都有' }
]

function ReferenceQuestion({
  multiSelect = false,
  required,
  allowOther = true,
  steps = false
}: {
  multiSelect?: boolean
  required?: true
  allowOther?: boolean
  steps?: boolean
}) {
  const [answer, setAnswer] = useState<AskAnswerSelection[] | null>(null)
  const [cancelled, setCancelled] = useState(false)
  return (
    <div
      data-native-chat-root="true"
      className="native-chat-appearance bg-chat-canvas p-4"
      style={nativeChatAppearanceStyle({})}
    >
      <NativeChatQuestionCard
        prompt={{
          questions: [
            { question, multiSelect, required, options },
            ...(steps
              ? [
                  {
                    question: '补充说明发生卡顿时的操作。',
                    multiSelect: false,
                    required,
                    options: []
                  }
                ]
              : [])
          ]
        }}
        allowOther={allowOther}
        onAnswer={setAnswer}
        onCancel={() => setCancelled(true)}
        shouldFocus
      />
      <output hidden data-fixture-answer>
        {answer && JSON.stringify(answer)}
      </output>
      <output hidden data-fixture-cancelled>
        {String(cancelled)}
      </output>
    </div>
  )
}

const settings = getDefaultSettings('/fixture')
const store = { settings: { ...settings, uiLanguage: 'zh' as const } }

export const reference = defineFixture({
  width: 840,
  store,
  render: () => <ReferenceQuestion />,
  interact: (frame) => frame.querySelector<HTMLTextAreaElement>('textarea')?.focus()
})

export const narrow = defineFixture({
  width: 360,
  store,
  render: () => <ReferenceQuestion />
})

export const multiSelect = defineFixture({
  width: 840,
  store,
  render: () => <ReferenceQuestion multiSelect />
})

export const required = defineFixture({
  width: 840,
  store,
  render: () => <ReferenceQuestion required />
})

export const choicesOnly = defineFixture({
  width: 840,
  store,
  render: () => <ReferenceQuestion multiSelect allowOther={false} />
})

export const steps = defineFixture({
  width: 840,
  store,
  render: () => <ReferenceQuestion steps />
})

export const requiredSteps = defineFixture({
  width: 840,
  store,
  render: () => <ReferenceQuestion required steps />
})

export const dictation = defineFixture({
  width: 840,
  store: {
    settings: {
      ...store.settings,
      voice: { ...settings.voice!, enabled: true }
    }
  },
  render: () => <ReferenceQuestion />
})
