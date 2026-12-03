import { ArrowLeftRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import type { AlternateAccountQuotaSummary } from './alternate-account-quota'

export function UsageQuickSwitchBanner({
  provider,
  alternateQuota,
  switching,
  onQuickSwitchAccount
}: {
  provider: ProviderRateLimits['provider']
  alternateQuota?: AlternateAccountQuotaSummary | null
  switching: boolean
  onQuickSwitchAccount?: (provider: ProviderRateLimits['provider'], accountId: string) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  if (!alternateQuota || !onQuickSwitchAccount) {
    return null
  }
  return (
    <div
      data-usage-quick-switch={provider}
      className="mx-3.5 mb-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/8 px-2.5 py-1.5 text-[11px]"
    >
      <span className="min-w-0 truncate text-muted-foreground">
        {t(
          'statusBar.usage.alternateAccountsHint',
          '{{count}} other accounts available (up to {{percent}}%)',
          { count: alternateQuota.availableCount, percent: alternateQuota.bestRemainingPercent }
        )}
      </span>
      <Button
        type="button"
        size="xs"
        variant="secondary"
        disabled={switching}
        className="h-6 shrink-0 gap-1 px-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
        onClick={(event) => {
          event.stopPropagation()
          onQuickSwitchAccount(provider, alternateQuota.bestAccountId)
        }}
      >
        {switching ? (
          <Loader2 className="size-3 animate-spin" />
        ) : (
          <ArrowLeftRight className="size-3" />
        )}
        <span>{t('statusBar.usage.quickSwitch', 'Switch now')}</span>
      </Button>
    </div>
  )
}
