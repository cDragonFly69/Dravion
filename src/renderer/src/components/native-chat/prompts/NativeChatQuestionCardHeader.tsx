import { Check, ChevronLeft, ChevronRight, CircleHelp, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import type { AskPrompt } from '../../../../../shared/native-chat/input/questions/native-chat-ask-types'
import { NativeChatPromptCollapseToggle } from './NativeChatPromptCollapse'

/** The card's accessible name: on a multi-step card, which step it is before the question. */
export function nativeChatQuestionCardLabel(
  t: Translate,
  question: AskPrompt['questions'][number],
  index: number,
  total: number
): string {
  if (total <= 1) {
    return question.question
  }
  return t(
    'components.native-chat.question.stepLabel',
    '{{value0}}, {{value1}} of {{value2}}: {{value3}}',
    {
      value0:
        question.header ||
        t('components.native-chat.question.step', 'Step {{value0}}', { value0: index + 1 }),
      value1: index + 1,
      value2: total,
      value3: question.question
    }
  )
}

export type NativeChatQuestionStep = { header: string; answered: boolean }

/** The card's band: what is being asked, where in a multi-step card, and fold/cancel. */
export function NativeChatQuestionCardHeader({
  steps,
  index,
  disabled,
  cancelDisabled,
  onGoTo,
  onAcceptRecommended,
  onCollapse,
  onCancel
}: {
  steps: readonly NativeChatQuestionStep[]
  index: number
  disabled: boolean
  cancelDisabled: boolean
  onGoTo: (index: number) => void
  onAcceptRecommended?: () => void
  onCollapse?: () => void
  /** Without it (nothing to dismiss) there is no ×. */
  onCancel?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const total = steps.length
  const current = steps[index]!
  return (
    <div
      data-native-chat-dock-pinned
      // Its icon buttons take the options' focus outline, not the shared ring.
      className="flex min-h-9 shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs text-muted-foreground [&_button:focus-visible]:ring-0 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-2 [&_button:focus-visible]:outline-ring [&_button:focus-visible]:outline-solid"
    >
      {total > 1 ? (
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto scrollbar-none">
          {steps.map((step, stepIndex) => {
            const active = stepIndex === index
            return (
              <button
                key={`${stepIndex}:${step.header}`}
                type="button"
                disabled={disabled}
                data-native-chat-question-step-pill=""
                aria-current={active ? 'step' : undefined}
                onClick={() => onGoTo(stepIndex)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs transition-colors disabled:pointer-events-none',
                  active
                    ? 'bg-accent font-semibold text-foreground'
                    : 'font-medium text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                )}
              >
                <span
                  className={cn(
                    'inline-grid size-4 shrink-0 place-items-center rounded-full text-2xs font-semibold tabular-nums',
                    step.answered
                      ? 'bg-status-success/16 text-status-success'
                      : active
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-foreground/8 text-muted-foreground'
                  )}
                >
                  {step.answered ? (
                    <Check
                      aria-label={
                        active
                          ? t('components.native-chat.question.answered', 'Answered')
                          : undefined
                      }
                      aria-hidden={!active || undefined}
                      className="size-2.5"
                      strokeWidth={3}
                    />
                  ) : (
                    stepIndex + 1
                  )}
                </span>
                <span className="max-w-28 truncate">{step.header}</span>
              </button>
            )
          })}
          <span className="sr-only">
            {t('components.native-chat.question.stepOf', '{{value0}} of {{value1}}', {
              value0: index + 1,
              value1: total
            })}
          </span>
        </div>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <CircleHelp aria-hidden className="size-3.5 shrink-0" />
          <span className="min-w-0 truncate">
            {t('components.native-chat.question.title', 'Question')}
          </span>
          {current.header &&
          current.header !==
            t('components.native-chat.question.step', 'Step {{value0}}', { value0: 1 }) ? (
            <span className="truncate font-medium text-muted-foreground">· {current.header}</span>
          ) : null}
        </div>
      )}
      {onAcceptRecommended ? (
        <button
          type="button"
          disabled={disabled}
          data-native-chat-question-accept-recommended=""
          onClick={onAcceptRecommended}
          className="shrink-0 rounded-md px-2 py-0.5 text-2xs font-semibold text-status-success transition-colors hover:bg-status-success/12 disabled:pointer-events-none disabled:opacity-50"
        >
          {t('components.native-chat.question.acceptRecommended', 'Use recommended')}
        </button>
      ) : null}
      {total > 1 ? (
        <>
          <StepButton
            label={t('components.native-chat.question.previous', 'Previous question')}
            disabled={disabled || index === 0}
            onClick={() => onGoTo(index - 1)}
          >
            <ChevronLeft />
          </StepButton>
          <StepButton
            label={t('components.native-chat.question.nextQuestion', 'Next question')}
            disabled={disabled || index === total - 1}
            onClick={() => onGoTo(index + 1)}
          >
            <ChevronRight />
          </StepButton>
        </>
      ) : null}
      {onCollapse ? (
        <NativeChatPromptCollapseToggle expanded disabled={disabled} onToggle={onCollapse} />
      ) : null}
      {onCancel ? (
        <Button
          type="button"
          variant="muted-field-icon"
          size="icon-xs"
          onClick={onCancel}
          disabled={cancelDisabled}
          aria-label={t('components.native-chat.question.cancel', 'Cancel')}
        >
          <X />
        </Button>
      ) : null}
    </div>
  )
}

function StepButton({
  label,
  disabled,
  onClick,
  children
}: {
  label: string
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <Button
      type="button"
      variant="muted-field-icon"
      size="icon-xs"
      data-native-chat-question-step
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  )
}
