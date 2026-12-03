import { Plus, Minus, X, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'

export function BulkActionBar({
  selectedCount,
  stageableCount,
  unstageableCount,
  onStage,
  onUnstage,
  onClear,
  isExecuting
}: {
  selectedCount: number
  stageableCount: number
  unstageableCount: number
  onStage: () => void
  onUnstage: () => void
  onClear: () => void
  isExecuting: boolean
}) {
  const t = useTranslate()
  return (
    <div className="shrink-0 p-2 bg-background/95 backdrop-blur-sm border-t border-border shadow-lg animate-in slide-in-from-bottom-2">
      <div className="flex flex-wrap items-center gap-2 justify-between bg-accent/30 p-1.5 pr-2 rounded-md border border-border/50">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground ml-1">
          {isExecuting ? (
            <Loader2 className="size-4 animate-spin text-muted-foreground" />
          ) : (
            <span className="tabular-nums">
              {t(
                'auto.components.right.sidebar.BulkActionBar.selectedCount',
                '{{count}} selected',
                { count: selectedCount, defaultValue_one: '{{count}} selected' }
              )}
            </span>
          )}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {stageableCount > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="px-2 pointer-coarse:min-h-11"
              onClick={onStage}
              disabled={isExecuting}
            >
              <Plus className="size-4" />
              {t('auto.components.right.sidebar.BulkActionBar.stageCount', 'Stage ({{count}})', {
                count: stageableCount
              })}
            </Button>
          )}
          {unstageableCount > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="px-2 pointer-coarse:min-h-11"
              onClick={onUnstage}
              disabled={isExecuting}
            >
              <Minus className="size-4" />
              {t(
                'auto.components.right.sidebar.BulkActionBar.unstageCount',
                'Unstage ({{count}})',
                {
                  count: unstageableCount
                }
              )}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="ml-0.5 text-muted-foreground hover:text-foreground hover:bg-muted"
            aria-label={t('bots.items.pill.clear', 'Clear selection')}
            onClick={onClear}
            disabled={isExecuting}
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
