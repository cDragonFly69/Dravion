import type {
  AgentJournalFreeTextInput,
  AgentJournalQuestion
} from '../../../agent-session/journal/agent-session-journal-types'
import {
  isAgentSessionQuestionAnswered,
  type AgentSessionQuestionAnswer
} from '../../../agent-session/requests/prompts/agent-session-question-answer'
import type { AskAnswerSelection } from './native-chat-ask-answer'
import type { AskPrompt } from './native-chat-ask-types'
import { askTypedText } from './native-chat-ask-card-rules'

/** A structured prompt drawn with the same stepped card as a terminal ask. */
type StructuredQuestionCard = {
  prompt: AskPrompt
  allowOther: boolean[]
  freeTextInputs: (AgentJournalFreeTextInput | undefined)[]
}

export function structuredQuestionCard(
  questions: readonly AgentJournalQuestion[]
): StructuredQuestionCard {
  return {
    prompt: {
      questions: questions.map((question) => ({
        question: question.question,
        ...(question.header ? { header: question.header } : {}),
        multiSelect: question.multiSelect,
        options: question.options.map((option) => ({
          label: option.label,
          ...(option.description ? { description: option.description } : {}),
          ...(option.preview ? { preview: option.preview } : {})
        })),
        ...(question.skippable ? {} : { required: true as const })
      }))
    },
    allowOther: questions.map((question) => Boolean(question.freeTextQuestionId)),
    freeTextInputs: questions.map((question) => question.freeTextInput)
  }
}

/** One entry per question, a skipped one left empty; null when nothing was answered. */
export function structuredQuestionAnswers(
  questions: readonly AgentJournalQuestion[],
  selections: readonly AskAnswerSelection[]
): AgentSessionQuestionAnswer[] | null {
  const answers = questions.map((question, index) => {
    const selection = selections[index]
    const other =
      selection?.other === undefined
        ? undefined
        : askTypedText(selection.other, question.freeTextInput)
    const selected = (selection?.indices ?? []).flatMap((optionIndex) => {
      const option = question.options[optionIndex]
      return option ? [option] : []
    })
    // Single-choice transports accept one answer, so carry its choice and note as free text.
    const combined =
      !question.multiSelect && question.freeTextQuestionId && selected.length === 1 && other
        ? `${selected[0]!.label}\n\n${other}`
        : undefined
    return {
      questionId: question.id,
      optionIds: combined ? [] : selected.map((option) => option.id),
      ...(other !== undefined && (other.length > 0 || question.freeTextInput?.allowEmpty)
        ? { other: combined ?? other }
        : {})
    }
  })
  return answers.some((answer, index) => isAgentSessionQuestionAnswered(questions[index]!, answer))
    ? answers
    : null
}
