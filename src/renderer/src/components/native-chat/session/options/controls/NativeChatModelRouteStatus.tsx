import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'

export function NativeChatModelRouteStatus(props: {
  catalogLabel?: string
  onRefresh?: () => void
  sourceError?: string | null
  error: string | null
}) {
  const t = useTranslate()
  return (
    <>
      {props.catalogLabel || props.onRefresh ? (
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border px-3 py-1 text-xs text-muted-foreground">
          {props.catalogLabel ? <span>{props.catalogLabel}</span> : null}
          {props.onRefresh ? (
            <Button
              variant="ghost"
              size="icon-xs"
              className="ml-auto"
              aria-label={t('modelRoute.refreshSources', 'Refresh model sources')}
              onClick={props.onRefresh}
            >
              <RefreshCw />
            </Button>
          ) : null}
        </div>
      ) : null}
      {props.sourceError || props.error ? (
        <div className="max-h-32 shrink-0 space-y-1 overflow-y-auto border-t border-border px-3 py-2 text-xs text-muted-foreground scrollbar-sleek">
          {props.sourceError ? (
            <p>
              {t('modelRoute.sourceError', 'Model source: {{error}}', { error: props.sourceError })}
            </p>
          ) : null}
          {props.error ? (
            <p role="alert" className="text-destructive">
              {props.error}
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  )
}
