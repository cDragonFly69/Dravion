import { defineFixture } from '../../../component-fixtures/component-fixture'
import type { AskPrompt } from '../../../../../shared/native-chat/input/questions/native-chat-ask-types'
import { NativeChatAsyncQuestionStrip } from './NativeChatAsyncQuestionStrip'
import { NativeChatQuestionCard } from './NativeChatQuestionCard'

const PROMPT: AskPrompt = {
  replyAsMessage: true,
  questions: [
    {
      question:
        '截图中具体哪些位置点击没有反应？我已在排查日志页；如果方便，请写出按钮或标签名称，例如“小程序 / Pipi 后端 / 网关”、顶部导航、“性能 / 用户行为 / AI 分析”或日志右侧图标。',
      header: '',
      options: [],
      multiSelect: false
    }
  ]
}

const TWO: AskPrompt = {
  replyAsMessage: true,
  questions: [
    PROMPT.questions[0]!,
    {
      question: '修好后需要我顺便把置灰按钮的提示文案补上吗？',
      header: '',
      options: [],
      multiSelect: false
    }
  ]
}

/** What a free-text async question shows above the composer now. */
export const strip = defineFixture({
  width: 720,
  render: () => (
    <div className="bg-chat-pane pb-2">
      <NativeChatAsyncQuestionStrip prompt={PROMPT} isSubmitting={false} onSkip={() => {}} />
    </div>
  )
})

export const stripTwoQuestions = defineFixture({
  width: 720,
  render: () => (
    <div className="bg-chat-pane pb-2">
      <NativeChatAsyncQuestionStrip prompt={TWO} isSubmitting={false} onSkip={() => {}} />
    </div>
  )
})

/** The full card the same question used to open, with its own field and Submit. */
export const cardBefore = defineFixture({
  width: 720,
  render: () => (
    <NativeChatQuestionCard
      prompt={PROMPT}
      freeTextInputs={[{ initialValue: '置灰的按钮，还有就是想要你把他给' }]}
      onAnswer={() => {}}
      onCancel={() => {}}
    />
  )
})
