import { defineFixture } from '@/component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../../../shared/tavro-profiles/constants'
import { NativeChatModelSources } from './NativeChatModelSources'
import type { NativeChatCcSwitchControl } from './use-native-chat-cc-switch'

const busyControl: NativeChatCcSwitchControl = {
  app: 'codex',
  currentClientApp: 'codex',
  available: true,
  busy: false,
  error: null,
  providers: [
    {
      id: 'sub-gmail',
      name: 'c1762035794@gmail.com',
      current: false,
      authentication: 'official',
      subscription: true,
      models: []
    },
    {
      id: 'kernex',
      name: 'Kernex',
      current: true,
      authentication: 'api',
      models: [{ id: 'gpt-6.1-sol', label: 'GPT-6.1-Sol', reasoningLevels: ['low', 'high'] }]
    },
    {
      id: 'openai-official',
      name: 'OpenAI Official',
      current: false,
      authentication: 'api',
      models: [
        { id: 'gpt-6.1-sol', label: 'GPT-6.1-Sol', reasoningLevels: ['low', 'medium', 'high'] }
      ]
    }
  ],
  selection: {
    route: { app: 'codex', providerId: 'kernex', model: 'gpt-6.1-sol' },
    canChange: false,
    canChangeOptions: true,
    modelPicked: true,
    reason: '当前对话正在运行中；点选其他账号可先浏览模型，停止当前回复后即可切换本对话来源。',
    reasonCode: 'busy'
  },
  refresh: () => {},
  select: async () => {},
  startChat: async () => {}
}

export const busySelectable = defineFixture({
  width: 400,
  store: { settings: { ...getDefaultSettings('/fixture'), uiLanguage: 'zh' } },
  render: () => (
    <div className="bg-background p-4">
      <div className="rounded-xl border border-border bg-popover shadow-lg">
        <NativeChatModelSources
          control={busyControl}
          alternate={{ providers: [], error: null }}
          antigravity={{
            providers: [
              {
                id: 'antigravity-account:acct-1',
                name: 'dragonfly@gmail.com',
                current: true,
                authentication: 'official',
                subscription: true,
                models: []
              }
            ],
            activeProviderId: 'antigravity-account:acct-1',
            error: null
          }}
          currentApp="codex"
          selectedBrowse={{
            app: 'antigravity',
            providerId: 'antigravity-account:acct-1',
            brand: 'google'
          }}
          reason={busyControl.selection?.reason}
          onBrowse={async () => {}}
          onRefresh={() => {}}
          onManageAccount={() => {}}
        />
      </div>
    </div>
  )
})
