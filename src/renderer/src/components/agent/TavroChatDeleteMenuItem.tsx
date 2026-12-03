import { Trash2 } from 'lucide-react'
import { ContextMenuItem } from '@/components/ui/context-menu'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { MenuItemBlockedReason } from '@/components/ui/menu-item-blocked-reason'
import {
  useDeleteTavroChat,
  useTavroChatDeleteHostReason,
  type TavroChatDeleteTarget
} from '@/lib/agent-session/chat-deletion/tavro-chat-delete'

export function TavroChatDeleteMenuItem({
  label,
  target,
  kind
}: {
  label: string
  target: TavroChatDeleteTarget
  kind: 'context' | 'dropdown'
}): React.JSX.Element {
  const deleteChat = useDeleteTavroChat()
  const reason = useTavroChatDeleteHostReason(target.hostId)
  const Item = kind === 'context' ? ContextMenuItem : DropdownMenuItem
  return (
    <MenuItemBlockedReason
      reason={reason}
      label={label}
      side={kind === 'context' ? 'right' : 'left'}
      render={(blocked) => (
        <Item
          variant="destructive"
          {...blocked}
          onSelect={reason ? undefined : () => void deleteChat(target)}
        >
          <Trash2 className="size-3.5" />
          {label}
        </Item>
      )}
    />
  )
}
