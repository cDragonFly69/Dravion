import { useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { nativeChatQuestionOptionLabel } from '../../../../../shared/native-chat/input/questions/native-chat-question-option-label'

// Stable, so it runs when the preview opens rather than on every render; the option list is height-capped.
function revealPreview(element: HTMLPreElement | null): void {
  element?.scrollIntoView?.({ block: 'nearest' })
}

export function NativeChatQuestionOption({
  badge,
  label,
  description,
  preview,
  selected,
  disabled,
  onSelect,
  onEnter
}: {
  badge: string
  label: string
  description?: string
  /** Shown under the row while it is selected or toggled open, as the agent wrote it. */
  preview?: string
  selected: boolean
  disabled: boolean
  onSelect: () => void
  /** Enter on the row: the card picks it, or confirms when it is the chosen single-select row. */
  onEnter: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [previewExpanded, setPreviewExpanded] = useState(false)
  const { shown, recommended } = nativeChatQuestionOptionLabel(label)
  const showPreview = Boolean(preview && (selected || previewExpanded))
  return (
    <div
      className={cn(
        'group rounded-md text-foreground outline-offset-2 outline-ring transition-colors has-[>div>button[aria-pressed]:focus-visible]:outline-2 has-[>div>button[aria-pressed]:focus-visible]:outline-solid',
        selected ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60'
      )}
    >
      <div className="flex items-start gap-1">
        <button
          type="button"
          disabled={disabled}
          onClick={onSelect}
          // On the row, not the card's key hook, so Enter works when the card did not take focus;
          // preventDefault stops the native Enter click from toggling the row instead.
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) {
              return
            }
            event.preventDefault()
            if (
              !event.repeat &&
              !event.metaKey &&
              !event.ctrlKey &&
              !event.altKey &&
              !event.shiftKey
            ) {
              onEnter()
            }
          }}
          aria-pressed={selected}
          className="flex min-h-8 min-w-0 flex-1 items-start gap-2 rounded-md px-2 py-1.5 text-left focus-visible:outline-none disabled:pointer-events-none"
        >
          <span
            className={cn(
              'mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-sm text-xs tabular-nums transition-colors',
              selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
            )}
          >
            {selected ? <Check className="size-3" strokeWidth={3} /> : badge}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm leading-snug">
              {recommended ? <span className="sr-only">{label}</span> : null}
              <span aria-hidden={recommended || undefined}>{shown}</span>
              {recommended ? (
                <span
                  aria-hidden
                  data-native-chat-question-recommended
                  className="ml-1.5 inline-block rounded-full bg-status-success/16 px-1.5 align-[1px] text-2xs leading-4 font-semibold whitespace-nowrap text-status-success"
                >
                  {t('components.native-chat.question.recommended', 'Recommended')}
                </span>
              ) : null}
            </span>
            {description ? (
              <span className="mt-0.5 block whitespace-pre-wrap break-words text-xs leading-normal text-muted-foreground">
                {description}
              </span>
            ) : null}
          </span>
          <ArrowRight
            aria-hidden
            className={cn(
              'mt-0.5 ml-auto size-4 shrink-0 text-muted-foreground transition-opacity',
              selected
                ? 'opacity-100'
                : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
            )}
          />
        </button>
        {preview && !selected ? (
          <button
            type="button"
            disabled={disabled}
            onClick={(event) => {
              event.stopPropagation()
              setPreviewExpanded((open) => !open)
            }}
            className="mt-1.5 mr-2 shrink-0 rounded-md px-1.5 py-0.5 text-2xs font-medium text-muted-foreground transition-colors hover:bg-card hover:text-foreground disabled:pointer-events-none"
          >
            {previewExpanded
              ? t('components.native-chat.question.hidePreview', 'Hide')
              : t('components.native-chat.question.preview', 'Preview')}
          </button>
        ) : null}
      </div>
      {/* Indented to the label column (padding + badge + gap) and pulled up against the description. */}
      {showPreview ? (
        <pre
          ref={revealPreview}
          className="mr-2 mb-2 ml-8.5 max-h-56 overflow-auto whitespace-pre rounded-md border border-border/60 bg-chat-code-surface px-2.5 py-2 font-mono text-chat-code leading-snug text-chat-foreground scrollbar-sleek"
        >
          {preview}
        </pre>
      ) : null}
    </div>
  )
}
