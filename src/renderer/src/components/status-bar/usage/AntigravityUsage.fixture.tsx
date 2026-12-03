import { defineFixture } from '../../../component-fixtures/component-fixture'
import { setRendererUiLanguage } from '@/i18n/i18n'
import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { ProviderPanel } from './provider-usage-panel'
import { ProviderSegment } from './StatusBarProviderSegment'
import { ProviderDetailsMenu } from './ProviderDetailsMenu'
import { openAntigravitySignInSettings } from '@/components/provider-accounts/open-antigravity-sign-in-settings'

const reading: ProviderRateLimits = {
  provider: 'antigravity',
  status: 'ok',
  session: null,
  weekly: null,
  updatedAt: Date.now(),
  error: null,
  buckets: [
    { name: 'Gemini Models · 5h', usedPercent: 60, windowMinutes: 300 },
    { name: 'Gemini Models · weekly', usedPercent: 25, windowMinutes: 10080 },
    { name: 'Claude and GPT models · 5h', usedPercent: 0, windowMinutes: 300 },
    { name: 'Claude and GPT models · weekly', usedPercent: 0, windowMinutes: 10080 }
  ].map((bucket) => ({
    ...bucket,
    resetsAt: Date.now() + bucket.windowMinutes * 60000,
    resetDescription: null
  }))
}

export const groups = defineFixture({
  width: 980,
  setup: () => setRendererUiLanguage('zh'),
  render: () => (
    <div className="flex flex-col gap-3 bg-background p-3 text-xs">
      <div className="flex items-center gap-3 rounded border border-border p-2">
        <ProviderSegment p={reading} display="remaining" mode="verbose" />
      </div>
      <div className="flex items-center gap-3 rounded border border-border p-2">
        <ProviderSegment p={reading} display="remaining" mode="compact" />
      </div>
      <div className="max-w-md rounded border border-border p-3">
        <ProviderPanel p={reading} usagePercentageDisplay="remaining" />
      </div>
    </div>
  )
})

export const unavailable = defineFixture({
  width: 480,
  setup: () => setRendererUiLanguage('zh'),
  render: () => (
    <div className="bg-background p-3">
      <ProviderPanel
        p={{
          ...reading,
          buckets: [],
          status: 'error',
          error: 'Could not read official Antigravity usage.',
          usageMetadata: { source: 'cli', failureKind: 'network' }
        }}
        usagePercentageDisplay="remaining"
      />
    </div>
  )
})

export const eligibility = defineFixture({
  width: 480,
  setup: () => setRendererUiLanguage('zh'),
  render: () => (
    <div className="flex max-w-md flex-col gap-3 bg-background p-3 text-xs">
      <ProviderPanel
        p={{
          ...reading,
          buckets: [],
          status: 'unavailable',
          error: 'Your Google account needs Antigravity eligibility verification.',
          usageMetadata: { source: 'cli', failureKind: 'no-subscription' }
        }}
        usagePercentageDisplay="remaining"
      />
    </div>
  )
})

export const eligibilityMenu = defineFixture({
  width: 600,
  setup: () => setRendererUiLanguage('zh'),
  render: () => (
    <div className="bg-background p-3">
      <ProviderDetailsMenu
        provider={{
          ...reading,
          buckets: [],
          status: 'unavailable',
          error: 'Your Google account needs Antigravity eligibility verification.',
          usageMetadata: { source: 'cli', failureKind: 'no-subscription' }
        }}
        ariaLabel="Antigravity"
        onManageAccounts={() => openAntigravitySignInSettings(undefined)}
      />
    </div>
  )
})
