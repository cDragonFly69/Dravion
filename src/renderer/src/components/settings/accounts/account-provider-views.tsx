import type { Translate } from '@/i18n/use-translate'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import type { RateLimitState } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import type { AccountProviderView } from './AccountProviderSwitcher'
import { AccountProviderIcon } from './AccountProviderIcon'
import type { AccountsPaneSectionModel } from './accounts-pane-types'
import { getAccountsClaudeSearchEntries } from './accounts-claude-search'
import {
  getAccountsCodexSearchEntries,
  getAccountsCursorSearchEntries,
  getAccountsGrokSearchEntries,
  getAccountsAntigravitySearchEntries,
  getAccountsMiniMaxSearchEntries,
  getAccountsOpencodeSearchEntries,
  getAccountsZcodePlanSearchEntries
} from './accounts-search'
import { matchesSettingsSearch } from '../search/settings-search'
import { GrokAccountsSection } from './providers/GrokAccountsSection'
import { AntigravityAccountsSection } from './providers/AntigravityAccountsSection'
import { CursorAccountsSection } from './providers/CursorAccountsSection'
import { ZcodePlanAccountsSection } from './usage/ZcodePlanAccountsSection'
import { renderClaudeAccountsSection } from './claude/accounts-pane-claude-section'
import { renderCodexAccountsSection } from './codex/accounts-pane-codex-section'
import { renderOpenCodeAccountsSection } from './providers/accounts-pane-opencode-section'
import { MiniMaxAccountsSection } from './usage/MiniMaxAccountsSection'
import { ManagedDataAccountsSection } from './providers/ManagedDataAccountsSection'
import type { UsageHostSettingsModel } from './usage/use-usage-host-settings'
import type { UsageCredentialHost } from './usage/usage-credential-host'
import { CcSwitchAccountsSection } from './CcSwitchAccountsSection'

export function createAccountProviderViews({
  model,
  t,
  intlLocale,
  accountOwnerKey,
  accountOwnerPlatform,
  usageCredentialHost,
  usageHostSettings,
  miniMaxRateLimits
}: {
  model: AccountsPaneSectionModel
  t: Translate
  intlLocale: string
  accountOwnerKey: string
  accountOwnerPlatform: NodeJS.Platform | null
  usageCredentialHost: UsageCredentialHost
  usageHostSettings: UsageHostSettingsModel
  miniMaxRateLimits: RateLimitState['minimax']
}): AccountProviderView[] {
  const {
    accountOwner,
    accountRuntime,
    accountRuntimeSentenceLabel,
    searchQuery,
    isRemoteAccountScope,
    recordFeatureInteraction
  } = model
  const claudeSectionShown = matchesSettingsSearch(searchQuery, getAccountsClaudeSearchEntries())
  const codexSectionShown = matchesSettingsSearch(searchQuery, getAccountsCodexSearchEntries())
  // A desktop reads Grok/Cursor from its own files; the web client gets its server's meter.
  const readsOwnerGrokCursor = !isRemoteAccountScope || isWebClientLocation()
  return [
    {
      id: 'claude',
      label: t('accounts.providers.names.claude', 'Claude'),
      icon: <AccountProviderIcon id="claude" />,
      matchesSearch: claudeSectionShown,
      content: (
        <>
          {renderClaudeAccountsSection(model, t, intlLocale)}
          {!isRemoteAccountScope && accountRuntime.runtime === 'host' && window.api?.ccSwitch ? (
            <CcSwitchAccountsSection app="claude" />
          ) : null}
        </>
      )
    },
    {
      id: 'codex',
      label: t('accounts.providers.names.codex', 'Codex'),
      icon: <AccountProviderIcon id="codex" />,
      matchesSearch: codexSectionShown,
      content: (
        <>
          {renderCodexAccountsSection(model, t, intlLocale)}
          {!isRemoteAccountScope && accountRuntime.runtime === 'host' && window.api?.ccSwitch ? (
            <CcSwitchAccountsSection app="codex" />
          ) : null}
        </>
      )
    },
    {
      id: 'antigravity',
      label: t('accounts.providers.names.antigravity', 'Antigravity'),
      icon: <AccountProviderIcon id="antigravity" />,
      matchesSearch: matchesSettingsSearch(searchQuery, getAccountsAntigravitySearchEntries()),
      content: (
        <AntigravityAccountsSection
          key={`antigravity:${accountOwnerKey}:${accountRuntime.runtime}:${accountRuntime.wslDistro ?? ''}`}
          owner={accountOwner}
          target={{ runtime: accountRuntime.runtime, wslDistro: accountRuntime.wslDistro }}
          label={accountRuntimeSentenceLabel}
          ownerPlatform={accountOwnerPlatform}
        />
      )
    },
    {
      id: 'opencode',
      label: t('accounts.providers.names.opencode', 'OpenCode'),
      icon: <AccountProviderIcon id="opencode" />,
      matchesSearch: !searchQuery || /opencode|account|账户|账号/i.test(searchQuery),
      content: (
        <div id="accounts-opencode">
          <ManagedDataAccountsSection provider="opencode" target={accountOwner} />
        </div>
      )
    },
    {
      id: 'devin',
      label: t('accounts.providers.names.devin', 'Devin'),
      icon: <AccountProviderIcon id="devin" />,
      matchesSearch: !searchQuery || /devin|account|账户|账号/i.test(searchQuery),
      content: (
        <div id="accounts-devin">
          <ManagedDataAccountsSection provider="devin" target={accountOwner} />
        </div>
      )
    },
    {
      id: 'opencode-go',
      label: t('accounts.providers.names.opencodeGo', 'OpenCode Go'),
      icon: <AccountProviderIcon id="opencode-go" />,
      matchesSearch: matchesSettingsSearch(searchQuery, getAccountsOpencodeSearchEntries()),
      content: renderOpenCodeAccountsSection(model, t)
    },
    {
      id: 'minimax',
      label: t('accounts.providers.names.minimax', 'MiniMax'),
      icon: <AccountProviderIcon id="minimax" />,
      matchesSearch: matchesSettingsSearch(searchQuery, getAccountsMiniMaxSearchEntries()),
      content: (
        <MiniMaxAccountsSection
          key={`minimax:${accountOwnerKey}`}
          host={usageCredentialHost}
          usageSettings={usageHostSettings}
          miniMaxRateLimits={isRemoteAccountScope ? null : miniMaxRateLimits}
          recordFeatureInteraction={recordFeatureInteraction}
        />
      )
    },
    ...(readsOwnerGrokCursor
      ? [
          {
            id: 'grok' as const,
            label: t('accounts.providers.names.grok', 'Grok'),
            icon: <AccountProviderIcon id="grok" />,
            matchesSearch: matchesSettingsSearch(searchQuery, getAccountsGrokSearchEntries()),
            content: <GrokAccountsSection />
          },
          {
            id: 'cursor' as const,
            label: t('accounts.providers.names.cursor', 'Cursor'),
            icon: <AccountProviderIcon id="cursor" />,
            matchesSearch: matchesSettingsSearch(searchQuery, getAccountsCursorSearchEntries()),
            content: <CursorAccountsSection />
          }
        ]
      : []),
    {
      id: 'zcode',
      label: t('accounts.providers.names.zcode', 'GLM Coding Plan'),
      icon: <AccountProviderIcon id="zcode" />,
      matchesSearch: matchesSettingsSearch(searchQuery, getAccountsZcodePlanSearchEntries()),
      content: (
        <ZcodePlanAccountsSection
          key={`zcode:${accountOwnerKey}`}
          host={usageCredentialHost}
          usageSettings={usageHostSettings}
        />
      )
    }
  ]
}
