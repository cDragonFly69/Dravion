// Ported from pingdotgg/t3code@34846ca8d66b90e6da7323c447e24c2631e50cf9 (MIT, Copyright 2026 T3 Tools Inc.).
// See resources/licenses/t3-code/LICENSE and docs/source-provenance.md.
import { useUsageMessages as useGT } from './usage-messages'
import { useIntlLocale as useLocale } from '@/i18n/use-translate'
import { formatPercent, formatTokens, formatUsd } from './usage-format'
import { isModelCostUnknown, type ModelTotals, type UsageChartWindow } from './usage-view-types'
import type { UsageOverviewModelRow } from '../usage-overview-types'
import { ProviderInstanceIcon } from './UsageProviderMark'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { UsageProviderChart, type UsageChartMetric } from './UsageProviderChart'
import { UsageShareBar } from './UsageShareBar'
import {
  cacheHitRate,
  costPerMillionTokens,
  costTypeSegments,
  speedCostSegments,
  tokenTypeSegments
} from './usage-breakdown'
import { PROVIDER_PRESENTATION } from './usage-providers'

export function UsageModelDialog({
  model,
  row,
  metric,
  chartWindow,
  onClose
}: {
  readonly model: ModelTotals
  readonly row: UsageOverviewModelRow
  readonly metric: UsageChartMetric
  readonly chartWindow: UsageChartWindow
  readonly onClose: () => void
}) {
  const gt = useGT()
  const locale = useLocale()
  const usage = {
    daily: row.daily ?? [],
    hourly: row.hourly ?? [],
    categoryCost: {
      ...row.costDetails?.categoryCostUsd,
      input: row.costDetails?.categoryCostUsd.input ?? 0,
      cacheRead: row.costDetails?.categoryCostUsd.cacheRead ?? 0,
      cacheWrite: row.costDetails?.categoryCostUsd.cacheWrite ?? 0,
      output: row.costDetails?.categoryCostUsd.output ?? 0,
      unsplit: row.costDetails ? 0 : model.costUsd
    },
    speedCost: { standard: 0, fast: 0, ultrafast: 0, premium: 0 }
  }
  const providers = [model.provider]
  const presentation = PROVIDER_PRESENTATION[model.provider]
  const costUnknown = isModelCostUnknown(model)
  const hitRate = cacheHitRate(model)
  const perMillion = costPerMillionTokens(model)
  const stats = [
    { label: gt('Cost'), value: costUnknown ? gt('Unpriced') : formatUsd(model.costUsd, locale) },
    { label: gt('Tokens'), value: formatTokens(model.totalTokens) },
    perMillion === null
      ? null
      : { label: gt('Per 1M tokens'), value: formatUsd(perMillion, locale) },
    hitRate === null ? null : { label: gt('Cache hit'), value: formatPercent(hitRate) }
  ].filter((stat) => stat !== null)

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <DialogContent
        overlayClassName="t3-usage-backdrop"
        className="t3-usage-model gap-0 overflow-y-auto rounded-2xl p-0 max-h-[calc(100dvh-2rem)] sm:max-w-3xl"
      >
        <DialogHeader className="p-6 text-left">
          <div className="flex items-center gap-2">
            <ProviderInstanceIcon
              driverKind={presentation.driverKind}
              displayName={presentation.label}
              iconClassName="size-5"
            />
            <DialogTitle className="text-xl">{model.model}</DialogTitle>
          </div>
          <DialogDescription>
            {presentation.label}
            {costUnknown
              ? ''
              : ` · ${gt('{share} of cost', { share: formatPercent(model.costShare) })}`}
          </DialogDescription>
        </DialogHeader>
        <div className="px-6 pb-6">
          <div className="flex flex-col gap-8">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className="flex min-w-0 flex-col gap-0.5">
                  <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                  <dd className="text-2xl font-semibold text-foreground">{stat.value}</dd>
                </div>
              ))}
            </dl>

            {/* Unpriced cost is unknown, not zero, so its trend shows tokens. */}
            {(
              chartWindow.resolution === 'hour' ? row.hourly !== undefined : row.daily !== undefined
            ) ? (
              <UsageProviderChart
                providers={providers}
                days={chartWindow.days}
                daily={usage.daily}
                hours={chartWindow.hours}
                hourly={usage.hourly}
                metric={costUnknown ? 'tokens' : metric}
                referenceTime={chartWindow.referenceTime}
                resolution={chartWindow.resolution}
                timeZone={chartWindow.timeZone}
                hour12={chartWindow.hour12}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                {gt('Model history is unavailable for this snapshot.')}
              </p>
            )}

            <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {costUnknown ? null : (
                <UsageShareBar
                  label={gt('Cost by type')}
                  segments={costTypeSegments(usage.categoryCost)}
                  format={(value: number) => formatUsd(value, locale)}
                />
              )}
              <UsageShareBar
                label={gt('Tokens by type')}
                segments={tokenTypeSegments(model.tokens)}
                format={formatTokens}
              />
              {usage.speedCost.fast + usage.speedCost.ultrafast > 0 ? (
                <UsageShareBar
                  label={gt('Cost by speed')}
                  segments={speedCostSegments(usage.speedCost)}
                  format={(value: number) => formatUsd(value, locale)}
                  aside={<SpeedPremium premiumUsd={usage.speedCost.premium} />}
                />
              ) : null}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function SpeedPremium({ premiumUsd }: { readonly premiumUsd: number }) {
  const gt = useGT()
  const locale = useLocale()
  return (
    <span className="text-xs text-muted-foreground">
      {gt('Premium')}{' '}
      <span className="text-foreground tabular-nums">{formatUsd(premiumUsd, locale)}</span>
    </span>
  )
}
