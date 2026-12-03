import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { CcSwitchCatalogError } from '../../../../../../../shared/cc-switch/cc-switch-types'

export function NativeChatModelCatalogState(props: {
  loading: boolean
  error: CcSwitchCatalogError | null
  onRetry: () => void
  cached?: boolean
}) {
  const t = useTranslate()
  if (props.cached) {
    return (
      <p role="status">
        {t(
          'modelRoute.cachedCatalogNotice',
          'Showing the saved model catalog. The update check failed.'
        )}
      </p>
    )
  }
  if (props.loading) {
    return (
      <span role="status">
        {t('modelRoute.loadingOfficialModels', 'Loading official model catalog…')}
      </span>
    )
  }
  const message =
    props.error === 'unavailable'
      ? t(
          'modelRoute.catalogNotPublished',
          'This brand’s public model catalog is not connected yet.'
        )
      : props.error === 'invalid'
        ? t(
            'modelRoute.catalogFormatChanged',
            'The official model catalog format has changed. Enter a model ID to continue.'
          )
        : props.error === 'storage'
          ? t(
              'modelRoute.catalogStorageFailed',
              'The local model catalog could not be read or saved. Retry to load it from the official source.'
            )
          : props.error
            ? t(
                'modelRoute.catalogNetworkFailed',
                'The official model catalog could not be reached. Check your connection or enter a model ID.'
              )
            : t(
                'modelRoute.emptyOfficialCatalog',
                'No models were returned by the official catalog.'
              )
  return (
    <div className="space-y-2 text-xs text-muted-foreground">
      <p role={props.error ? 'alert' : 'status'}>{message}</p>
      <p>
        {t(
          'modelRoute.customWhileOffline',
          'You can still enter a model ID in search and use your selected API provider.'
        )}
      </p>
      {props.error !== 'unavailable' && (
        <div className="flex flex-wrap justify-center gap-1">
          <Button size="sm" variant="ghost" onClick={props.onRetry}>
            {t('modelRoute.retryProviderModels', 'Retry model catalog')}
          </Button>
        </div>
      )}
    </div>
  )
}
