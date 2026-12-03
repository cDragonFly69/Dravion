import React from 'react'
import { ChevronDown, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/class-names'
import type { PrimaryAction } from '../review/source-control-primary-action-types'
import { PrimaryActionTooltip } from '../review/source-control-primary-action-tooltip'

export function CommitActionMenu({
  showComposer,
  primaryAction,
  PrimaryIcon,
  showSpinner,
  showChevronSpinner,
  moreCommitAndRemoteActionsLabel,
  dropdownMenuContent,
  onPrimaryAction
}: {
  showComposer: boolean
  primaryAction: PrimaryAction
  PrimaryIcon?: React.ComponentType<{
    className?: string
    'aria-hidden'?: boolean | 'true' | 'false'
  }>
  showSpinner: boolean
  showChevronSpinner: boolean
  moreCommitAndRemoteActionsLabel: string
  dropdownMenuContent: React.ReactNode
  onPrimaryAction: () => void
}): React.JSX.Element {
  return (
    // Keep action and chevron together so edit/commit/push stays in one vertical band.
    <div className={cn('flex min-w-0 items-stretch gap-1', showComposer && 'mt-1')}>
      <div className="flex min-w-0 flex-1 items-stretch">
        <PrimaryActionTooltip action={primaryAction} side="top">
          <span className="flex min-w-0 flex-1" tabIndex={primaryAction.disabled ? 0 : undefined}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={primaryAction.disabled}
              onClick={() => onPrimaryAction()}
              className="min-h-9 w-full rounded-r-none px-3 pointer-coarse:min-h-11"
            >
              {showSpinner ? (
                <Loader2 className="size-4 animate-spin" />
              ) : PrimaryIcon ? (
                <PrimaryIcon className="size-4" aria-hidden="true" />
              ) : null}
              <span className="truncate">{primaryAction.label}</span>
            </Button>
          </span>
        </PrimaryActionTooltip>
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  className={cn(
                    'rounded-l-none border-l border-border shrink-0',
                    // Dim with the primary but keep the chevron clickable because remote actions may remain valid.
                    primaryAction.disabled && 'opacity-50'
                  )}
                  aria-label={moreCommitAndRemoteActionsLabel}
                >
                  {showChevronSpinner ? (
                    <Loader2 className="size-4.5 animate-spin" />
                  ) : (
                    <ChevronDown className="size-4.5" />
                  )}
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={6}>
              {moreCommitAndRemoteActionsLabel}
            </TooltipContent>
          </Tooltip>
          {dropdownMenuContent}
        </DropdownMenu>
      </div>
    </div>
  )
}
