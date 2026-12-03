import { useEffect, useId, useState, type ReactNode } from 'react'
import { Archive, ChevronDown, Pin } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useSettingsTargetReveal } from '../section-layout/settings-target-highlight'
import {
  DEFAULT_HIDDEN_ACCOUNT_PROVIDERS,
  readHiddenAccountProviders,
  writeHiddenAccountProviders,
  type AccountProviderId
} from './account-provider-preferences'

export type AccountProviderView = {
  id: AccountProviderId
  label: string
  icon: ReactNode
  matchesSearch: boolean
  content: ReactNode
}

function ProviderPanel({
  provider,
  active,
  onReveal
}: {
  provider: AccountProviderView
  active: boolean
  onReveal: () => void
}): React.JSX.Element {
  const revealRef = useSettingsTargetReveal<HTMLDivElement>(onReveal)
  return (
    <TabsContent
      ref={revealRef}
      value={provider.id}
      forceMount
      hidden={!active}
      className={cn('min-w-0', !active && 'hidden')}
      data-account-provider-panel={provider.id}
    >
      {provider.content}
    </TabsContent>
  )
}

export function AccountProviderSwitcher({
  providers,
  ownerKey,
  searching = false
}: {
  providers: readonly AccountProviderView[]
  ownerKey: string
  searching?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const labelId = useId()
  const [initial] = useState(() => {
    try {
      return { hidden: readHiddenAccountProviders(window.localStorage, ownerKey), error: null }
    } catch (error) {
      return { hidden: DEFAULT_HIDDEN_ACCOUNT_PROVIDERS, error: String(error) }
    }
  })
  const [hidden, setHidden] = useState(initial.hidden)
  const [selected, setSelected] = useState<AccountProviderId | null>(
    () => providers.find((provider) => !initial.hidden.includes(provider.id))?.id ?? null
  )
  const [otherOpen, setOtherOpen] = useState(false)
  useEffect(() => {
    if (initial.error) {
      toast.error(
        t('accounts.providers.readError', 'Could not read your provider view preferences.'),
        {
          description: initial.error
        }
      )
    }
  }, [initial.error, t])

  const matching = providers.filter((provider) => provider.matchesSearch)
  const active = searching
    ? (matching.find((provider) => provider.id === selected) ?? matching[0])
    : providers.find((provider) => provider.id === selected)
  const common = providers.filter((provider) => !hidden.includes(provider.id))
  const stored = providers.filter((provider) => hidden.includes(provider.id))
  // Search and deep links may reveal a stored provider without changing the user's preferences.
  const tabs = searching
    ? matching
    : providers.filter((provider) => !hidden.includes(provider.id) || provider.id === active?.id)
  const activeStored = active ? hidden.includes(active.id) : false

  function changeVisibility(provider: AccountProviderId, store: boolean): void {
    const next = store ? [...hidden, provider] : hidden.filter((id) => id !== provider)
    try {
      writeHiddenAccountProviders(window.localStorage, ownerKey, next)
    } catch (error) {
      toast.error(
        t(
          'accounts.providers.saveError',
          'Could not save your provider view preferences. The view is unchanged.'
        ),
        {
          description: String(error)
        }
      )
      return
    }
    setHidden(next)
    if (!store) {
      setSelected(provider)
      setOtherOpen(false)
    } else if (selected === provider) {
      setSelected(providers.find((item) => !next.includes(item.id))?.id ?? null)
      if (common.length === 1) {
        setOtherOpen(true)
      }
    }
  }

  return (
    <Tabs
      value={active?.id ?? ''}
      onValueChange={(id) => {
        const provider = providers.find((item) => item.id === id)
        if (provider) {
          setSelected(provider.id)
        }
      }}
      spacing="relaxed"
      className="@container"
    >
      <div className="space-y-3" data-account-provider-navigation>
        <p id={labelId} className="text-sm text-muted-foreground">
          {t(
            'accounts.providers.help',
            'Switch providers to manage accounts. Store the ones you do not use.'
          )}
        </p>
        {tabs.length > 0 && (
          <TabsList aria-labelledby={labelId} variant="tiles" size="wrap">
            {tabs.map((provider) => (
              <TabsTrigger key={provider.id} value={provider.id}>
                <span aria-hidden className="flex size-5 items-center justify-center">
                  {provider.icon}
                </span>
                {provider.label}
              </TabsTrigger>
            ))}
          </TabsList>
        )}
        {stored.length > 0 && !searching && (
          <div className="rounded-lg border border-border">
            <Collapsible open={otherOpen} onOpenChange={setOtherOpen}>
              <CollapsibleTrigger variant="summary" className="min-h-10">
                <span className="flex items-center gap-2">
                  <Archive className="size-4" aria-hidden />
                  {t('accounts.providers.other', 'Other providers ({{count}})', {
                    count: stored.length
                  })}
                </span>
                <ChevronDown
                  aria-hidden
                  className={cn('size-4 transition-transform', otherOpen && 'rotate-180')}
                />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="grid grid-cols-1 gap-2 border-t border-border p-3 @min-[420px]:grid-cols-2">
                  {stored.map((provider) => (
                    <div
                      key={provider.id}
                      className="flex min-w-0 items-center gap-1 rounded-md border border-border p-1"
                    >
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-10 min-w-0 flex-1 justify-start"
                        onClick={() => {
                          setSelected(provider.id)
                          setOtherOpen(false)
                        }}
                        aria-label={t('accounts.providers.view', 'View {{provider}}', {
                          provider: provider.label
                        })}
                      >
                        <span
                          aria-hidden
                          className="flex size-5 shrink-0 items-center justify-center"
                        >
                          {provider.icon}
                        </span>
                        <span className="truncate">{provider.label}</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-10 shrink-0"
                        onClick={() => changeVisibility(provider.id, false)}
                        aria-label={t('accounts.providers.pinNamed', 'Pin {{provider}}', {
                          provider: provider.label
                        })}
                      >
                        <Pin className="size-4" aria-hidden />
                        {t('accounts.providers.pin', 'Pin')}
                      </Button>
                    </div>
                  ))}
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        )}
      </div>
      {active ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <span className="text-sm font-medium">
            {active.label}
            {activeStored && (
              <span className="ml-2 font-normal text-muted-foreground">
                {t('accounts.providers.stored', 'Stored')}
              </span>
            )}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="min-h-9"
            onClick={() => changeVisibility(active.id, !activeStored)}
          >
            {activeStored ? <Pin className="size-4" /> : <Archive className="size-4" />}
            {activeStored
              ? t('accounts.providers.pin', 'Pin')
              : t('accounts.providers.store', 'Store provider')}
          </Button>
        </div>
      ) : (
        <p
          className="rounded-md border border-dashed border-border p-5 text-sm text-muted-foreground"
          role="status"
        >
          {searching
            ? t('accounts.providers.noMatches', 'No matching providers.')
            : t(
                'accounts.providers.empty',
                'Choose a provider from Other providers, or pin one here for quick access.'
              )}
        </p>
      )}
      {/* Keep account forms mounted so switching providers, searching and revealing deep links preserve drafts. */}
      {providers.map((provider) => (
        <ProviderPanel
          key={provider.id}
          provider={provider}
          active={active?.id === provider.id}
          onReveal={() => setSelected(provider.id)}
        />
      ))}
    </Tabs>
  )
}
