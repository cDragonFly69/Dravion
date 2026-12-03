import { useRef } from 'react'
import { Copy, MoreHorizontal, Reply } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'

async function copyMessageId(id: string, copied: string, failed: string): Promise<void> {
  try {
    await window.api.ui.writeClipboardText(id)
    toast.success(copied)
  } catch {
    toast.error(failed)
  }
}

export function NativeChatMessageMenu({
  messageId,
  onReply
}: {
  messageId: string
  onReply?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const replying = useRef(false)
  const label = t('components.native-chat.messageMenu.label', 'Message actions')
  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) {
          replying.current = false
        }
      }}
    >
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-native-chat-message-menu
          aria-label={label}
          title={label}
          className="icon-control flex size-8 shrink-0 items-center justify-center rounded-md text-chat-foreground-faint transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent data-[state=open]:text-accent-foreground"
        >
          <MoreHorizontal className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        side="top"
        onCloseAutoFocus={(event) => {
          if (replying.current) {
            event.preventDefault()
          }
        }}
      >
        <DropdownMenuItem
          disabled={!onReply}
          onSelect={() => {
            replying.current = true
            onReply?.()
          }}
        >
          <Reply />
          {t('components.native-chat.messageMenu.reply', 'Reply')}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() =>
            void copyMessageId(
              messageId,
              t('components.native-chat.messageMenu.copied', 'Message ID copied'),
              t('components.native-chat.messageMenu.failed', 'Unable to copy message ID')
            )
          }
        >
          <Copy />
          {t('components.native-chat.messageMenu.copyId', 'Copy message ID')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
