import { ArrowDown, ArrowUp, MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'

export type QueuedMessageReorderMenuState = {
  pending: boolean
  onMoveUp?: () => void
  onMoveDown?: () => void
}

export function NativeChatQueuedMessageReorderMenu({
  reorder,
  onOpenChange
}: {
  reorder: QueuedMessageReorderMenuState
  onOpenChange: (open: boolean) => void
}): React.JSX.Element {
  const t = useTranslate()
  const label = t('components.native-chat.queuedMessages.orderActions', 'Message order')

  return (
    <DropdownMenu onOpenChange={onOpenChange}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="min-h-[24px] min-w-[24px]"
              aria-label={label}
            >
              <MoreHorizontal className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={4}>
          {label}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="start" side="top" sideOffset={4} collisionPadding={8}>
        <DropdownMenuItem
          disabled={reorder.pending || !reorder.onMoveUp}
          onSelect={() => reorder.onMoveUp?.()}
        >
          <ArrowUp />
          {t('components.native-chat.queuedMessages.moveUp', 'Move up')}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={reorder.pending || !reorder.onMoveDown}
          onSelect={() => reorder.onMoveDown?.()}
        >
          <ArrowDown />
          {t('components.native-chat.queuedMessages.moveDown', 'Move down')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
