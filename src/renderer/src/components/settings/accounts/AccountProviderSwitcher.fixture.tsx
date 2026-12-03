import { useState } from 'react'
import { defineFixture } from '../../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../shared/tavro-profiles/constants'
import { Input } from '@/components/ui/input'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { AccountProviderSwitcher } from './AccountProviderSwitcher'
import { AccountProviderIcon } from './AccountProviderIcon'
import {
  ACCOUNT_PROVIDER_IDS,
  writeHiddenAccountProviders,
  type AccountProviderId
} from './account-provider-preferences'

const names: Record<AccountProviderId, string> = {
  claude: 'Claude',
  codex: 'Codex',
  antigravity: 'Antigravity',
  opencode: 'OpenCode',
  devin: 'Devin',
  'opencode-go': 'OpenCode Go',
  minimax: 'MiniMax',
  grok: 'Grok',
  cursor: 'Cursor',
  zcode: 'GLM Coding Plan'
}

function ProviderViewFixture(): React.JSX.Element {
  const [query, setQuery] = useState('')
  return (
    <div className="settings-view-shell bg-background p-6 text-foreground">
      <div className="space-y-5">
        <Input
          aria-label="Search providers"
          placeholder="搜索提供商"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <AccountProviderSwitcher
          ownerKey="fixture"
          searching={Boolean(query)}
          providers={ACCOUNT_PROVIDER_IDS.map((id) => ({
            id,
            label: names[id],
            icon: <AccountProviderIcon id={id} />,
            matchesSearch: names[id].toLowerCase().includes(query.toLowerCase()),
            content: (
              <div id={`accounts-${id}`}>
                <SettingsGroup
                  title={`${names[id]} 账户`}
                  description="界面验证示例，不包含真实账户或凭据。"
                >
                  <div className="space-y-3 py-4">
                    <label htmlFor={`fixture-${id}`} className="text-sm">
                      账户备注
                    </label>
                    <Input
                      id={`fixture-${id}`}
                      aria-label={`${names[id]} draft`}
                      placeholder="输入内容后切换提供商"
                    />
                  </div>
                </SettingsGroup>
              </div>
            )
          }))}
        />
      </div>
    </div>
  )
}

export const common = defineFixture({
  width: 720,
  store: { settings: { ...getDefaultSettings('/fixture'), uiLanguage: 'zh' } },
  setup: () => localStorage.removeItem('dravion.accounts.providers.v1:fixture'),
  render: () => <ProviderViewFixture />
})

export const narrow = defineFixture({ ...common, width: 360 })
export const allStored = defineFixture({
  ...common,
  setup: () => writeHiddenAccountProviders(localStorage, 'fixture', ACCOUNT_PROVIDER_IDS)
})
export const english = defineFixture({
  ...common,
  store: { settings: { ...getDefaultSettings('/fixture'), uiLanguage: 'en' } }
})
