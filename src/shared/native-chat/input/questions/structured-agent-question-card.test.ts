import { expect, it } from 'vitest'
import {
  isValidAgentSessionQuestionAnswers,
  legacyAgentSessionQuestionAnswers,
  legacyAgentSessionSelectedOptionId
} from '../../../agent-session/requests/prompts/agent-session-question-answer'
import { structuredQuestionAnswers } from './structured-agent-question-card'

it('preserves a single choice and its note through current and legacy answer validation', () => {
  const question = {
    id: 'q1',
    question: '卡顿出现在哪一步？',
    multiSelect: false,
    options: [
      { id: 'submit', label: '提交后' },
      { id: 'typing', label: '输入时' }
    ],
    freeTextQuestionId: 'q1'
  }
  const answers = structuredQuestionAnswers([question], [{ indices: [0], other: '约等三秒' }])!
  expect(answers).toEqual([{ questionId: 'q1', optionIds: [], other: '提交后\n\n约等三秒' }])
  expect(isValidAgentSessionQuestionAnswers([question], answers)).toBe(true)
  const encoded = legacyAgentSessionSelectedOptionId({}, answers)!
  expect(legacyAgentSessionQuestionAnswers(question, encoded)).toEqual(answers)
  expect(
    isValidAgentSessionQuestionAnswers([{ ...question, freeTextQuestionId: undefined }], answers)
  ).toBe(false)
  const twoChoices = structuredQuestionAnswers([question], [{ indices: [0, 1], other: '补充' }])!
  expect(isValidAgentSessionQuestionAnswers([question], twoChoices)).toBe(false)
})
