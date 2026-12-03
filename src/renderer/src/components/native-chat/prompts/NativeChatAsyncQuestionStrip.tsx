import { useState } from 'react'
import { MessageCircleQuestionMark, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { AskPrompt } from '../../../../../shared/native-chat/input/questions/native-chat-ask-types'
import { usePromptCardColumn } from './NativeChatPromptCollapse'

/** Async free-text questions need no second input: the composer's next send is the answer. */
export function nativeChatAsyncQuestionAnswersInComposer(prompt: AskPrompt): boolean {
  return prompt.replyAsMessage === true && prompt.questions.every((q) => q.options.length === 0)
}

/** A compact strip above the composer naming what the agent asked; clicking it hands focus to the composer. */
export function NativeChatAsyncQuestionStrip({
  prompt,
  isSubmitting,
  onSkip,
  onFocusComposer
}: {
  prompt: AskPrompt
  isSubmitting: boolean
  onSkip: () => void
  onFocusComposer?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const column = usePromptCardColumn('px-3 sm:px-4')
  const [expanded, setExpanded] = useState(false)
  const many = prompt.questions.length > 1
  return (
    <div data-native-chat-async-question-strip className={cn(column, 'shrink-0 bg-chat-pane')}>
      <div
        role="group"
        aria-label={t(
          'components.native-chat.question.awaitingReply',
          'Agent is waiting for your reply'
        )}
        aria-busy={isSubmitting}
        className={cn(
          'flex items-start gap-2 rounded-lg border border-primary/28 bg-primary/9 py-1.5 pr-1.5 pl-3',
          isSubmitting && 'opacity-60'
        )}
      >
        <MessageCircleQuestionMark aria-hidden className="mt-0.5 size-3.5 shrink-0 text-primary" />
        <button
          type="button"
          // Reveals the full text and hands typing to the composer in one click.
          onClick={() => {
            setExpanded((value) => !value)
            onFocusComposer?.()
          }}
          aria-expanded={expanded}
          className="min-w-0 flex-1 cursor-text text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/45"
        >
          <ol className="flex flex-col gap-0.5 text-sm leading-snug text-foreground">
            {prompt.questions.map((q, i) => (
              <li
                key={`${i}:${q.question}`}
                className={cn('break-words whitespace-pre-line', !expanded && 'line-clamp-2')}
              >
                {many ? (
                  <span className="mr-1 font-medium tabular-nums text-muted-foreground">
                    {i + 1}.
                  </span>
                ) : null}
                {q.question}
              </li>
            ))}
          </ol>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {isSubmitting
              ? t('components.native-chat.question.sending', 'Sending…')
              : t('components.native-chat.question.replyBelow', 'Reply in the box below')}
          </span>
        </button>
        <Button
          type="button"
          variant="muted-field-icon"
          size="icon-xs"
          onClick={onSkip}
          disabled={isSubmitting}
          aria-label={t('components.native-chat.question.skip', 'Skip')}
          title={t('components.native-chat.question.skip', 'Skip')}
        >
          <X />
        </Button>
      </div>
    </div>
  )
}
