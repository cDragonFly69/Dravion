import React, { useState } from 'react'
import { GitBranchPlus, Pin, PinOff, Plus, Users } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'

export type CompactAgentSessionMeta = {
  /** Non-default Git branch or isolated worktree label shown as a quiet secondary line. */
  branchSubtitle?: string | null
  /** Fallback readable workspace label when raw session title is empty or filtered. */
  workspaceTitle?: string | null
  isActiveWorktree?: boolean
  isChildWorktree?: boolean
  isPinned?: boolean
  onTogglePin?: () => void
  onStartRename?: () => void
  onJoinCollaborator?: () => void
  onCreateChildWorktree?: () => void
}

const stopEvent = (event: React.SyntheticEvent) => {
  event.stopPropagation()
}

export function CompactAgentRowHoverSlot({
  meta,
  restingSlot
}: {
  meta: CompactAgentSessionMeta
  restingSlot: React.ReactNode
}): React.JSX.Element {
  const [quickMenuOpen, setQuickMenuOpen] = useState(false)
  return (
    <span className="relative inline-flex shrink-0 items-center justify-end">
      <span
        className={cn(
          'transition-opacity duration-150',
          quickMenuOpen
            ? 'pointer-events-none opacity-0'
            : 'can-hover:group-hover/compact-agent-row:pointer-events-none can-hover:group-hover/compact-agent-row:opacity-0'
        )}
      >
        {restingSlot}
      </span>
      <span
        className={cn(
          'absolute right-0 inline-flex items-center transition-opacity duration-150',
          quickMenuOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0 can-hover:group-hover/compact-agent-row:pointer-events-auto can-hover:group-hover/compact-agent-row:opacity-100 group-focus-within/compact-agent-row:pointer-events-auto group-focus-within/compact-agent-row:opacity-100'
        )}
      >
        <CompactAgentRowQuickActions meta={meta} onMenuOpenChange={setQuickMenuOpen} />
      </span>
    </span>
  )
}

export function CompactAgentRowQuickActions({
  meta,
  onMenuOpenChange
}: {
  meta: CompactAgentSessionMeta
  onMenuOpenChange?: (open: boolean) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const hasCreateMenu = Boolean(meta.onJoinCollaborator || meta.onCreateChildWorktree)
  if (!meta.onTogglePin && !hasCreateMenu) {
    return null
  }
  const pinLabel = meta.isPinned
    ? t('sidebar.quickActions.unpin', 'Unpin')
    : t('sidebar.quickActions.pin', 'Pin')

  return (
    <span
      data-compact-row-quick-actions=""
      className="inline-flex items-center gap-0.5"
      onClick={stopEvent}
      onMouseDown={stopEvent}
      onPointerDown={stopEvent}
    >
      {meta.onTogglePin ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={pinLabel}
          title={pinLabel}
          data-compact-row-pin=""
          className="size-5 rounded-md text-muted-foreground hover:bg-card hover:text-foreground"
          onClick={(event) => {
            event.stopPropagation()
            meta.onTogglePin?.()
          }}
        >
          {meta.isPinned ? <PinOff className="size-3" /> : <Pin className="size-3" />}
        </Button>
      ) : null}
      {hasCreateMenu ? (
        <DropdownMenu modal={false} onOpenChange={onMenuOpenChange}>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={t('sidebar.quickActions.addAgent', 'Add collaborator or branch')}
              title={t('sidebar.quickActions.addAgent', 'Add collaborator or branch')}
              data-compact-row-add=""
              className="size-5 rounded-md text-muted-foreground hover:bg-card hover:text-foreground"
              onClick={stopEvent}
            >
              <Plus className="size-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="bottom" className="w-56" onClick={stopEvent}>
            {meta.onJoinCollaborator ? (
              <DropdownMenuItem
                data-quick-action="join-workspace"
                onSelect={() => meta.onJoinCollaborator?.()}
              >
                <Users className="size-3.5 text-muted-foreground" />
                <span className="flex min-w-0 flex-col">
                  <span className="text-xs font-medium text-foreground">
                    {t('sidebar.quickActions.joinWorkspace', 'Add collaborator to workspace')}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {t('sidebar.quickActions.joinWorkspaceDesc', 'Share current code and branch')}
                  </span>
                </span>
              </DropdownMenuItem>
            ) : null}
            {meta.onCreateChildWorktree ? (
              <DropdownMenuItem
                data-quick-action="child-worktree"
                onSelect={() => meta.onCreateChildWorktree?.()}
              >
                <GitBranchPlus className="size-3.5 text-muted-foreground" />
                <span className="flex min-w-0 flex-col">
                  <span className="text-xs font-medium text-foreground">
                    {t(
                      'sidebar.quickActions.childWorktree',
                      'Try another approach in child branch'
                    )}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {t(
                      'sidebar.quickActions.childWorktreeDesc',
                      'Isolated worktree, review and merge when ready'
                    )}
                  </span>
                </span>
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </span>
  )
}
