import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'

export type CopyTavroIdMenuItemCopy = {
  label: string
  tooltip: string
  copied: string
  failed: string
}

// Module level: React Compiler can't lower try/catch/finally inside a component.
async function copyTavroId(
  resolveTavroSessionId: () => Promise<string | null>,
  copy: CopyTavroIdMenuItemCopy,
  onSettled: (() => void) | undefined
): Promise<void> {
  try {
    const tavroSessionId = await resolveTavroSessionId()
    if (tavroSessionId) {
      await window.api.ui.writeClipboardText(tavroSessionId)
      toast.success(copy.copied)
    } else {
      toast.error(copy.failed)
    }
  } catch {
    toast.error(copy.failed)
  } finally {
    onSettled?.()
  }
}

/** Copies an Tavro id the host resolves at click, `tavro_session_id:<id>`; null resolves as a failure. */
export function CopyTavroIdMenuItem({
  resolveTavroSessionId,
  copy,
  onSettled
}: {
  resolveTavroSessionId: () => Promise<string | null>
  copy: CopyTavroIdMenuItemCopy
  onSettled?: () => void
}): React.JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <DropdownMenuItem onSelect={() => void copyTavroId(resolveTavroSessionId, copy, onSettled)}>
          <Copy />
          {copy.label}
        </DropdownMenuItem>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={8} className="max-w-[220px]">
        {copy.tooltip}
      </TooltipContent>
    </Tooltip>
  )
}

/** Copies the chat's Tavro session ID from the host: `tavro_session_id:<root>`, which `/clear` keeps. */
export function NativeChatCopyTavroSessionIdMenuItem({
  resolveTavroSessionId
}: {
  resolveTavroSessionId: () => Promise<string | null>
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <CopyTavroIdMenuItem
      resolveTavroSessionId={resolveTavroSessionId}
      copy={{
        label: t('components.native-chat.contextMenu.copyTavroSessionId', 'Copy Tavro Session ID'),
        tooltip: t(
          'components.native-chat.contextMenu.tavroSessionIdTooltip',
          "Tavro's ID for this chat, separate from the agent CLI's own session ID. Agents use it to refer to each other through Tavro."
        ),
        copied: t(
          'components.native-chat.contextMenu.tavroSessionIdCopied',
          'Tavro session ID copied'
        ),
        failed: t(
          'components.native-chat.contextMenu.tavroSessionIdCopyFailed',
          'Unable to copy Tavro session ID'
        )
      }}
    />
  )
}
