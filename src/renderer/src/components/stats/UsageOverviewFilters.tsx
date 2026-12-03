import { ChevronDown, RefreshCw } from 'lucide-react'
import { Button } from '../ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '../ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip'
import type {
  UsageProviderFilter,
  UsageProviderOverview,
  UsageRange,
  UsageScope
} from './usage-overview-types'
import { useTranslate } from '@/i18n/use-translate'

type UsageFilterMenuProps<Value extends string> = {
  label: string
  selectedLabel: string
  value: Value | ''
  options: readonly { value: Value; label: string }[]
  onValueChange: (value: Value) => void
}

function UsageFilterMenu<Value extends string>({
  label,
  selectedLabel,
  value,
  options,
  onValueChange
}: UsageFilterMenuProps<Value>): React.JSX.Element {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="max-w-48 justify-between gap-2">
          <span className="truncate">{selectedLabel}</span>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(nextValue) => {
            const option = options.find((entry) => entry.value === nextValue)
            if (option) {
              onValueChange(option.value)
            }
          }}
        >
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function UsageOverviewFilters({
  providers,
  providerFilter,
  selectedScope,
  selectedRange,
  rangeLabel,
  canRefresh,
  isScanning,
  onProviderChange,
  onScopeChange,
  onRangeChange,
  onRefresh
}: {
  providers: UsageProviderOverview[]
  providerFilter: UsageProviderFilter
  selectedScope: UsageScope | undefined
  selectedRange: UsageRange | undefined
  rangeLabel: string
  canRefresh: boolean
  isScanning: boolean
  onProviderChange: (value: UsageProviderFilter) => void
  onScopeChange: (value: UsageScope) => void
  onRangeChange: (value: UsageRange) => void
  onRefresh: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const allProvidersLabel = t(
    'auto.components.stats.UsageOverviewPane.allProviders',
    'All providers'
  )
  const providerLabel =
    providerFilter === 'all'
      ? allProvidersLabel
      : (providers.find((provider) => provider.id === providerFilter)?.label ?? allProvidersLabel)
  const scopeLabel = selectedScope
    ? selectedScope === 'tavro'
      ? t('auto.components.stats.UsageOverviewPane.scopeTavro', 'Tavro worktrees')
      : t('auto.components.stats.UsageOverviewPane.scopeAll', 'All local usage')
    : t('auto.components.stats.UsageOverviewPane.mixedFilters', 'Mixed filters')
  const rangeSelectedLabel = selectedRange
    ? rangeLabel
    : t('auto.components.stats.UsageOverviewPane.mixedFilters', 'Mixed filters')
  const providerOptions = [
    { value: 'all' as const, label: allProvidersLabel },
    ...providers.map((provider) => ({ value: provider.id, label: provider.label }))
  ]
  const scopeOptions: { value: UsageScope; label: string }[] = [
    {
      value: 'tavro',
      label: t('auto.components.stats.UsageOverviewPane.scopeTavro', 'Tavro worktrees')
    },
    {
      value: 'all',
      label: t('auto.components.stats.UsageOverviewPane.scopeAll', 'All local usage')
    }
  ]
  const rangeOptions: { value: UsageRange; label: string }[] = [
    { value: '24h', label: t('t3Usage.source.past24h', 'Past 24 hours') },
    { value: '7d', label: t('auto.components.stats.UsageOverviewPane.range7d', '7 days') },
    { value: '30d', label: t('auto.components.stats.UsageOverviewPane.range30d', '30 days') },
    { value: '90d', label: t('auto.components.stats.UsageOverviewPane.range90d', '90 days') },
    { value: 'all', label: t('auto.components.stats.UsageOverviewPane.rangeAll', 'All time') }
  ]

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <UsageFilterMenu
        label={t('auto.components.stats.UsageOverviewPane.providerFilter', 'Provider')}
        selectedLabel={providerLabel}
        value={providerFilter}
        options={providerOptions}
        onValueChange={onProviderChange}
      />
      <UsageFilterMenu
        label={t('auto.components.stats.UsageOverviewPane.scopeFilter', 'Scope')}
        selectedLabel={scopeLabel}
        value={selectedScope ?? ''}
        options={scopeOptions}
        onValueChange={onScopeChange}
      />
      <UsageFilterMenu
        label={t('auto.components.stats.UsageOverviewPane.rangeFilter', 'Date range')}
        selectedLabel={rangeSelectedLabel}
        value={selectedRange ?? ''}
        options={rangeOptions}
        onValueChange={onRangeChange}
      />
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onRefresh}
            disabled={!canRefresh || isScanning}
            aria-label={t(
              'auto.components.stats.UsageOverviewPane.e06d1baf5c',
              'Refresh usage overview'
            )}
          >
            <RefreshCw className={`size-3.5 ${isScanning ? 'animate-spin' : ''}`} />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={4}>
          {t('auto.components.stats.UsageOverviewPane.ca6bc5fded', 'Refresh')}
        </TooltipContent>
      </Tooltip>
    </div>
  )
}
