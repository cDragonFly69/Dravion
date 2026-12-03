import type { ComponentProps } from 'react'
import { Button } from '@/components/ui/button'

export type ComposerPrimaryActionState = 'send' | 'stop' | 'stopping' | 'steer'

/** The composer's round primary action (Send, Stop, Steer). `compact` fits a one-line box, beside its + button. */
export function NativeChatComposerPrimaryButton({
  variant,
  actionState = 'send',
  size = 'default',
  focusComposer,
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, 'size' | 'className' | 'onMouseDown'> & {
  actionState?: ComposerPrimaryActionState
  size?: 'default' | 'compact'
  focusComposer?: () => void
}): React.JSX.Element {
  const resolvedVariant =
    variant ??
    (actionState === 'stop' || actionState === 'stopping' ? 'composer-stop' : 'composer-send')

  return (
    <Button
      type="button"
      variant={resolvedVariant}
      size={size === 'compact' ? 'icon-round-compact' : 'icon-round'}
      data-composer-action-state={actionState}
      {...props}
      onMouseDown={(event) => {
        // A press keeps focus where it was; a focused button drops it to <body> when it disables.
        event.preventDefault()
        // Except in another split's chat editor, where Cmd/Ctrl+Enter would still send that chat's draft.
        const button = event.currentTarget
        const focusedChat = button.ownerDocument.activeElement
          ?.closest('[data-native-chat-prompt-editor]')
          ?.closest('[data-native-chat-root]')
        if (event.button === 0 && focusedChat && !focusedChat.contains(button)) {
          focusComposer?.()
        }
      }}
    >
      {actionState === 'stop' ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3px] rounded-full border border-current/25 motion-safe:animate-pulse"
        />
      ) : null}
      {children}
    </Button>
  )
}
