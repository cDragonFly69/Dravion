import { LoadingSpinner } from '../ui/LoadingSpinner'
import type { useUsageOverviewData } from './use-usage-overview-data'
import { useTranslate } from '@/i18n/use-translate'

type UsageOverviewFeedbackProps = {
  data: Pick<
    ReturnType<typeof useUsageOverviewData>,
    'selectedOverview' | 'failureGroups' | 'allProvidersKnown' | 'hasMixedFilters' | 'isScanning'
  >
}

export function UsageOverviewFeedback({
  data
}: UsageOverviewFeedbackProps): React.JSX.Element | null {
  const t = useTranslate()
  if (data.failureGroups.size > 0) {
    return (
      <div role="alert" className="my-4 space-y-1 text-sm text-destructive">
        {[...data.failureGroups].map(([message, names]) => (
          <p key={message}>
            {names.join(', ')}: {message}
          </p>
        ))}
      </div>
    )
  }
  const { hasAnyEnabledProvider, hasAnyData, providers } = data.selectedOverview
  if (
    (hasAnyEnabledProvider && hasAnyData && !data.hasMixedFilters) ||
    (data.allProvidersKnown && !hasAnyEnabledProvider)
  ) {
    return null
  }
  const waiting =
    !data.allProvidersKnown ||
    data.isScanning ||
    providers.some((provider) => provider.enabled && provider.lastScanCompletedAt === null)
  return (
    <div
      role="status"
      aria-busy={waiting}
      className="my-4 flex items-center gap-2 rounded-lg border border-dashed border-border/60 bg-card/30 px-4 py-5 text-sm text-muted-foreground"
    >
      {waiting ? <LoadingSpinner className="size-4 shrink-0" /> : null}
      {waiting
        ? data.isScanning
          ? t('auto.components.stats.usage.overview.sections.statusScanning', 'Scanning')
          : t('auto.components.status.bar.UsageRosterPanel.loadingUsage', 'Loading usage…')
        : data.hasMixedFilters
          ? t(
              'auto.components.stats.UsageOverviewPane.mixedFiltersDescription',
              'Providers use different scopes or date ranges. Choose shared filters to compare them.'
            )
          : t(
              'auto.components.stats.UsageOverviewPane.noLocalUsageYet',
              'No local Claude, Codex, OpenCode, or Muse usage found yet. The overview will populate after the next agent session writes token logs.'
            )}
    </div>
  )
}
