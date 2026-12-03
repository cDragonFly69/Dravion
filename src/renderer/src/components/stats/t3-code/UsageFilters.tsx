// Ported from pingdotgg/t3code@34846ca8d66b90e6da7323c447e24c2631e50cf9 (MIT, Copyright 2026 T3 Tools Inc.).
// See resources/licenses/t3-code/LICENSE and docs/source-provenance.md.
import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/class-names'
import { PROVIDER_ORDER, PROVIDER_PRESENTATION } from './usage-providers'
import type { UsageProviderKind } from './usage-view-types'
import { ProviderInstanceIcon } from './UsageProviderMark'
import { useUsageMessages } from './usage-messages'

function InlineButton({ className, ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        'inline-flex min-w-0 shrink-0 cursor-pointer items-center gap-0.5 font-medium text-foreground underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring',
        className
      )}
    />
  )
}
export function UsageMenuTrigger({ label }: { label: string }) {
  return (
    <DropdownMenuTrigger asChild>
      <InlineButton className="group/usage-provider max-w-full">
        <span className="min-w-0 truncate">{label}</span>
        <ChevronDown
          className="size-3.5 shrink-0 text-muted-foreground opacity-60 transition-opacity group-hover/usage-provider:opacity-100 group-focus-visible/usage-provider:opacity-100 group-data-[state=open]/usage-provider:opacity-100"
          aria-hidden
        />
      </InlineButton>
    </DropdownMenuTrigger>
  )
}
const popupClass =
  't3-usage-menu min-w-40 rounded-lg p-1 shadow-[0_16px_40px_-18px_rgb(0_0_0/55%)] dark:shadow-[0_18px_44px_-18px_rgb(0_0_0/80%)]'
const itemClass = 'min-h-8 rounded-sm py-1 pe-4 ps-8 text-base sm:min-h-7 sm:text-sm'
export function UsageProviderFilter({
  hiddenProviders,
  onChange
}: {
  hiddenProviders: ReadonlySet<UsageProviderKind>
  onChange: (providers: readonly UsageProviderKind[]) => void
}) {
  const gt = useUsageMessages()
  const visible = PROVIDER_ORDER.filter((p) => !hiddenProviders.has(p))
  const label =
    visible.length === PROVIDER_ORDER.length
      ? gt('All providers')
      : visible.length === 0
        ? gt('No providers')
        : visible.length === 1
          ? PROVIDER_PRESENTATION[visible[0]!].label
          : gt('{count} providers', { count: visible.length })
  return (
    <DropdownMenu>
      <UsageMenuTrigger label={label} />
      <DropdownMenuContent align="start" className={popupClass}>
        <DropdownMenuCheckboxItem
          className={itemClass}
          checked={hiddenProviders.size === 0}
          onSelect={(e) => e.preventDefault()}
          onCheckedChange={(checked) => onChange(checked ? [] : PROVIDER_ORDER)}
        >
          {gt('All providers')}
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        {PROVIDER_ORDER.map((provider) => (
          <DropdownMenuCheckboxItem
            key={provider}
            className={itemClass}
            checked={!hiddenProviders.has(provider)}
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={(checked) =>
              onChange(
                PROVIDER_ORDER.filter((entry) =>
                  entry === provider ? !checked : hiddenProviders.has(entry)
                )
              )
            }
          >
            <span className="flex min-w-0 items-center gap-2">
              <ProviderInstanceIcon driverKind={provider} iconClassName="size-3.5" />
              <span className="truncate">{PROVIDER_PRESENTATION[provider].label}</span>
            </span>
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
export function UsageEnvironmentFilter({
  label,
  selected,
  onChange,
  issues
}: {
  label: string
  selected: boolean
  onChange: (selected: boolean) => void
  issues: readonly string[]
}) {
  const gt = useUsageMessages()
  return (
    <DropdownMenu>
      <UsageMenuTrigger label={selected ? gt('All environments') : gt('No environments')} />
      <DropdownMenuContent align="start" className={popupClass}>
        <DropdownMenuCheckboxItem
          className={itemClass}
          checked={selected}
          onSelect={(e) => e.preventDefault()}
          onCheckedChange={onChange}
        >
          {gt('All environments')}
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          className={itemClass}
          checked={selected}
          onSelect={(e) => e.preventDefault()}
          onCheckedChange={onChange}
        >
          {label}
        </DropdownMenuCheckboxItem>
        {issues.map((issue) => (
          <p key={issue} className="max-w-80 px-2 py-2 text-xs text-muted-foreground">
            {issue}
          </p>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
