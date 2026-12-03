import React from 'react'
import { AlertTriangle, GitBranch, SquarePen, X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'

/** Match real tab chrome for same-frame creation handoff; name/cancel live here, status in the body. */
export default function WorktreeCreationTabStrip({
  title,
  isError,
  isDraft = false,
  reserveLeftTitlebarSpace,
  onCancel
}: {
  title: string
  isError: boolean
  isDraft?: boolean
  reserveLeftTitlebarSpace: boolean
  onCancel: () => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex h-(--app-header-height) shrink-0 items-stretch border-b border-border bg-card">
      {reserveLeftTitlebarSpace ? (
        // Use the same measured overhang as real tabs during creation handoff.
        <div
          className="shrink-0"
          style={
            {
              width: 'var(--left-titlebar-overhang)',
              WebkitAppRegion: 'no-drag'
            } as React.CSSProperties
          }
        />
      ) : null}
      <div className="flex h-full max-w-[240px] items-center gap-1.5 border-r border-border px-2.5 text-xs">
        {isError ? (
          <AlertTriangle className="size-3.5 shrink-0 text-destructive" />
        ) : isDraft ? (
          <SquarePen className="size-3.5 shrink-0 text-muted-foreground" />
        ) : (
          // Keep the tab glyph static; the body owns the single loading spinner.
          <GitBranch className="size-3.5 shrink-0 text-muted-foreground" />
        )}
        <span className="truncate font-medium text-foreground">{title}</span>
        <button
          type="button"
          title={t('auto.components.worktree.creation.WorktreeCreationPanel.532aea14ce', 'Cancel')}
          aria-label={t(
            'auto.components.worktree.creation.WorktreeCreationPanel.a3346fc6ed',
            'Cancel worktree creation'
          )}
          onClick={onCancel}
          className="icon-control flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-3" />
        </button>
      </div>
    </div>
  )
}
