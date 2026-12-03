import { defineFixture } from '@/component-fixtures/component-fixture'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { setRendererUiLanguage } from '@/i18n/i18n'
import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { ProviderSegment } from './StatusBarProviderSegment'
import { UsageRosterPanel } from './UsageRosterPanel'
import type { AlternateAccountQuotaSummary } from './alternate-account-quota'

const now = Date.now()

const codexDepleted: ProviderRateLimits = {
  provider: 'codex',
  planType: 'plus',
  status: 'ok',
  updatedAt: now,
  session: {
    usedPercent: 100,
    windowMinutes: 300,
    resetsAt: now + 80 * 60_000,
    resetDescription: null
  },
  weekly: {
    usedPercent: 16,
    windowMinutes: 10080,
    resetsAt: now + 4 * 24 * 60 * 60_000,
    resetDescription: null
  },
  error: null
}

const antigravityPartial: ProviderRateLimits = {
  provider: 'antigravity',
  status: 'ok',
  session: null,
  weekly: null,
  updatedAt: now,
  error: null,
  buckets: [
    { name: 'Gemini Models · 5h', usedPercent: 79, windowMinutes: 300 },
    { name: 'Gemini Models · weekly', usedPercent: 50, windowMinutes: 10080 },
    { name: 'Claude and GPT models · 5h', usedPercent: 100, windowMinutes: 300 },
    { name: 'Claude and GPT models · weekly', usedPercent: 50, windowMinutes: 10080 }
  ].map((bucket) => ({
    ...bucket,
    resetsAt: now + 120 * 60_000,
    resetDescription: null
  }))
}

const codexAlt: AlternateAccountQuotaSummary = {
  availableCount: 2,
  bestAccountId: 'acct-backup-1',
  bestRemainingPercent: 92
}

export const depletedWithAlternates = defineFixture({
  width: 480,
  setup: () => setRendererUiLanguage('zh'),
  render: () => (
    <div className="flex min-h-[420px] flex-col justify-end bg-background p-4">
      <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-xs">
        <DropdownMenu open modal={false}>
          <DropdownMenuTrigger asChild>
            <button type="button" className="inline-flex items-center gap-3">
              <span className="text-muted-foreground">剩余</span>
              <ProviderSegment
                p={codexDepleted}
                display="remaining"
                mode="compact"
                barMode="compact"
                alternateQuota={codexAlt}
              />
              <ProviderSegment
                p={antigravityPartial}
                display="remaining"
                mode="compact"
                barMode="compact"
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            align="start"
            sideOffset={8}
            variant="picker"
            className="w-[440px]"
          >
            <UsageRosterPanel
              providers={[codexDepleted, antigravityPartial]}
              display="remaining"
              statusBarUsageMode="verbose"
              onStatusBarUsageModeChange={() => {}}
              isRefreshing={false}
              onRefresh={() => {}}
              onOpenProvider={() => {}}
              onSignIn={() => {}}
              canSignIn={() => false}
              onManageAccounts={() => {}}
              onUsageDetails={() => {}}
              alternateQuotas={{ codex: codexAlt }}
              onQuickSwitchAccount={() => {}}
            />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
})
