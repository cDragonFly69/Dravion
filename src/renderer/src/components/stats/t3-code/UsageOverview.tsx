import { useState } from 'react'
import { cn } from '@/lib/class-names'
import { useUsageMessages } from './usage-messages'
import type {
  UsageOverviewModel,
  UsageOverviewModelRow,
  UsageDisplayMetric
} from '../usage-overview-types'
import type { DailyTotals } from './usage-data'
import type {
  UsageChartWindow,
  HourlyTotals,
  UsageProviderKind,
  SpeedCost
} from './usage-view-types'
import { usageViewData } from './usage-view-data'
import { Toggle, ToggleGroup } from './UsageToggleGroup'
import { UsageOverviewView } from './UsageOverviewView'
import { UsageModelDialog } from './UsageModelDialog'

const NO_HOURLY: readonly HourlyTotals[] = []

export function UsageOverview({
  overview,
  days,
  rangeLabel,
  metric,
  modelRows,
  onMetricChange,
  hideMetricToggle = false,
  hourly = NO_HOURLY,
  chartWindow,
  speedCost
}: {
  overview: UsageOverviewModel
  days: DailyTotals[]
  rangeLabel?: string
  metric: UsageDisplayMetric
  modelRows: UsageOverviewModelRow[]
  onMetricChange: (metric: UsageDisplayMetric) => void
  hideMetricToggle?: boolean
  hourly?: readonly HourlyTotals[]
  chartWindow?: UsageChartWindow
  speedCost?: SpeedCost
}) {
  const gt = useUsageMessages()
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const merged = usageViewData(overview, modelRows, days, hourly, speedCost)
  const selectedModel = merged.models.find((row) => `${row.provider}:${row.model}` === selectedKey)
  const selectedRow = modelRows.find((row) => `${row.providerId}:${row.label}` === selectedKey)
  const window: UsageChartWindow = chartWindow ?? {
    days: days.map((d) => d.day),
    hours: [],
    resolution: 'day',
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    hour12: false,
    referenceTime: undefined
  }
  const loadingProviders = new Set<UsageProviderKind>(
    overview.providers.filter((p) => p.isScanning).map((p) => p.id)
  )
  return (
    <div
      data-slot="t3-usage-overview"
      className={cn('flex min-w-0 flex-col gap-6', !hideMetricToggle && 'mt-4')}
    >
      {!hideMetricToggle && (
        <ToggleGroup
          value={[metric]}
          onValueChange={(next) => {
            if (next[0] === 'cost' || next[0] === 'tokens') {
              onMetricChange(next[0])
            }
          }}
          aria-label={gt('Usage metric')}
        >
          <Toggle value="cost">{gt('Cost')}</Toggle>
          <Toggle value="tokens">{gt('Tokens')}</Toggle>
        </ToggleGroup>
      )}
      <UsageOverviewView
        merged={merged}
        shownWindow={{ ...window, metric }}
        loadingProviders={loadingProviders}
        sourceMessages={rangeLabel ? [rangeLabel] : []}
        onSelectModel={setSelectedKey}
      />
      {selectedModel && selectedRow && (
        <UsageModelDialog
          model={selectedModel}
          row={selectedRow}
          metric={metric}
          chartWindow={window}
          onClose={() => setSelectedKey(null)}
        />
      )}
    </div>
  )
}
