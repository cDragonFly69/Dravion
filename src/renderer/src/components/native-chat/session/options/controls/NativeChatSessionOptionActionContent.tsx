import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import type { SessionOptionDescriptor } from '../../../../../../../shared/native-chat/input/native-chat-session-options'
import { NativeChatSessionOptionWriteGroup } from './NativeChatSessionOptionWriteGroup'

export function NativeChatSessionOptionActionContent({
  model,
  modelReason,
  busy,
  actionLabel,
  onAction,
  children
}: {
  model: SessionOptionDescriptor
  modelReason: string | null
  busy: boolean
  actionLabel: string
  onAction: () => void
  children: ReactNode
}): React.JSX.Element {
  return (
    <>
      <NativeChatSessionOptionWriteGroup busy={busy} className="flex flex-col p-1">
        {modelReason && !model.settable ? (
          <div className="px-2 py-1 text-xs text-muted-foreground">{modelReason}</div>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size="xs"
          disabled={!model.settable}
          className="w-full justify-start"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      </NativeChatSessionOptionWriteGroup>
      {children}
    </>
  )
}
