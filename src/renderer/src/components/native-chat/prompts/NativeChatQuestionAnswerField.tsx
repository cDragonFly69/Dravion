import { ImeTextarea } from '@/lib/text-input/ime/ime-text-field'
import { useRef, type ReactNode, type RefObject } from 'react'
import { Pencil } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { NativeChatDictationButton } from '../composer/controls/NativeChatDictationButton'
import { useNativeChatDictation } from '../composer/editor/use-native-chat-dictation'

const LINE_BREAKS = /[\r\n\u2028\u2029]/g

export function NativeChatQuestionAnswerField({
  multiline,
  value,
  chosen,
  disabled,
  takesFocus,
  placeholder,
  inputRef,
  actions,
  onChange,
  onPointerChoose,
  onEnter
}: {
  multiline: boolean
  value: string
  /** The typed text is included in the answer. */
  chosen: boolean
  disabled: boolean
  /** The card has no options, so opening it focuses this field. */
  takesFocus: boolean
  placeholder: string
  inputRef?: RefObject<HTMLTextAreaElement | null>
  actions?: ReactNode
  onChange: (value: string) => void
  onPointerChoose: () => void
  onEnter: () => void
}): React.JSX.Element {
  const localInputRef = useRef<HTMLTextAreaElement>(null)
  const fieldRef = inputRef ?? localInputRef
  const dictation = useNativeChatDictation(fieldRef, disabled)
  return (
    <div
      className={cn(
        'grid min-h-10 min-w-0 shrink-0 grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1 rounded-xl border border-border bg-background px-2 py-1 [--ring:var(--chat-link)] transition-colors focus-within:border-ring @sm:grid-cols-[auto_minmax(0,1fr)_auto]',
        multiline ? 'items-start' : 'items-center'
      )}
    >
      <Pencil
        aria-hidden
        className={cn('size-3.5 shrink-0 text-muted-foreground', multiline && 'mt-1.5')}
      />
      {/* Deliver free text verbatim as a tool result; composer slash commands and autocomplete do not apply. */}
      {multiline ? (
        <ImeTextarea
          ref={fieldRef}
          data-native-chat-answer-field
          data-native-chat-dock-content
          data-native-chat-prompt-card-focus-target={takesFocus || undefined}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onClick={onPointerChoose}
          placeholder={placeholder}
          className="scrollbar-sleek max-h-[12lh] min-h-16 min-w-0 flex-1 resize-none overflow-y-auto border-0 bg-transparent p-0 [field-sizing:content] text-sm text-foreground shadow-none outline-none focus-visible:ring-0 placeholder:text-muted-foreground disabled:cursor-default disabled:opacity-50"
        />
      ) : (
        <ImeTextarea
          ref={fieldRef}
          rows={1}
          data-native-chat-answer-field
          data-native-chat-dock-content
          data-native-chat-prompt-card-focus-target={takesFocus || undefined}
          disabled={disabled}
          value={value}
          // Enter submits, so a line break becomes a space; edit in place so a mid-draft paste keeps the caret.
          onChange={(e) => {
            const field = e.target
            const oneLine = field.value.replace(LINE_BREAKS, ' ')
            if (oneLine !== field.value) {
              const { selectionStart, selectionEnd } = field
              field.value = oneLine
              field.setSelectionRange(selectionStart, selectionEnd)
            }
            onChange(oneLine)
          }}
          // Select typed text on click; tabbing toward Submit must not replace a picked option.
          onClick={onPointerChoose}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              // A held Enter would answer each following no-option step in turn.
              if (!e.repeat) {
                onEnter()
              }
            }
          }}
          placeholder={placeholder}
          className={cn(
            'scrollbar-sleek max-h-[6lh] min-h-[1lh] min-w-0 flex-1 resize-none overflow-y-auto border-0 bg-transparent p-0 text-sm shadow-none outline-none focus-visible:ring-0 [field-sizing:content] placeholder:text-muted-foreground disabled:cursor-default disabled:opacity-50',
            chosen || !value ? 'text-foreground' : 'text-muted-foreground'
          )}
        />
      )}
      <div
        className={cn(
          'col-span-2 flex shrink-0 items-center justify-self-end gap-1 text-muted-foreground @sm:col-span-1',
          multiline ? 'self-end' : 'self-center'
        )}
      >
        <NativeChatDictationButton
          compact
          disabled={dictation.dictationDisabled}
          isDictating={dictation.isDictating}
          isHoldMode={dictation.isDictationHoldMode}
          onToggle={dictation.toggleDictation}
          onHoldStart={dictation.startHoldDictation}
          onHoldEnd={dictation.stopHoldDictation}
        />
        {actions}
      </div>
    </div>
  )
}
