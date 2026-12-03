import { translate } from '@/i18n/i18n'

export const CONFIRM_LABEL = {
  submit: () => translate('components.native-chat.question.send', 'Submit'),
  next: () => translate('components.native-chat.question.next', 'Next'),
  skip: () => translate('components.native-chat.question.skip', 'Skip')
} as const

export function NativeChatQuestionConfirmButton({
  label,
  disabled,
  onConfirm
}: {
  label: string
  disabled: boolean
  onConfirm: () => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onConfirm}
      className="inline-flex h-7 min-w-12 shrink-0 items-center justify-center rounded-full bg-primary px-2.5 text-xs font-medium whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-35 pointer-coarse:min-h-11"
    >
      {label}
    </button>
  )
}
