import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../../shared/tavro-profiles/constants'
import { AccountProviderIcon } from '../AccountProviderIcon'
import { T3AgentProvidersPanel, type T3AgentProviderItem } from './T3AgentProvidersPanel'

const SAMPLE_PROVIDERS: readonly T3AgentProviderItem[] = [
  {
    id: 'codex',
    label: 'Codex',
    icon: <AccountProviderIcon id="codex" />,
    matchesSearch: true,
    status: {
      key: 'ready',
      headline: '已就绪',
      detail: '2 个账号',
      badge: 'Plus'
    },
    content: (
      <div className="space-y-4">
        <div className="rounded-lg border border-border/70 bg-card/40 p-4">
          <div className="text-sm font-medium text-foreground">系统默认账号 · Codex CLI</div>
          <p className="mt-1 text-xs text-muted-foreground">
            已通过 ~/.codex 登录认证，支持一键切换多账号与 CC Switch API 源。
          </p>
        </div>
        <div className="rounded-lg border border-border/70 bg-card/40 p-4">
          <div className="text-sm font-medium text-foreground">CC Switch · 已配置 3 个源</div>
          <p className="mt-1 text-xs text-muted-foreground">
            直接同步到对话模型选择器，不改动 CC Switch 当前激活项。
          </p>
        </div>
      </div>
    )
  },
  {
    id: 'claude',
    label: 'Claude',
    icon: <AccountProviderIcon id="claude" />,
    matchesSearch: true,
    status: {
      key: 'ready',
      headline: '已就绪',
      detail: '1 个账号',
      badge: 'Max 20x'
    },
    content: (
      <div className="rounded-lg border border-border/70 bg-card/40 p-4">
        <div className="text-sm font-medium text-foreground">Claude Code 认证</div>
        <p className="mt-1 text-xs text-muted-foreground">已登录并可读取实时 5 小时/每周配额。</p>
      </div>
    )
  },
  {
    id: 'antigravity',
    label: 'Antigravity',
    icon: <AccountProviderIcon id="antigravity" />,
    matchesSearch: true,
    status: {
      key: 'warning',
      headline: '需要登录',
      detail: '点击完成授权'
    },
    content: (
      <div className="rounded-lg border border-border/70 bg-card/40 p-4">
        <div className="text-sm font-medium text-foreground">Antigravity 账号</div>
        <p className="mt-1 text-xs text-muted-foreground">登录后可同步 Gemini / Claude 额度。</p>
      </div>
    )
  },
  {
    id: 'cursor',
    label: 'Cursor',
    icon: <AccountProviderIcon id="cursor" />,
    matchesSearch: true,
    status: {
      key: 'disabled',
      headline: '未安装 CLI'
    },
    content: (
      <div className="rounded-lg border border-border/70 bg-card/40 p-4 text-xs text-muted-foreground">
        尚未在 PATH 中检测到 cursor-agent。
      </div>
    )
  }
]

export const desktop = defineFixture({
  width: 920,
  store: { settings: { ...getDefaultSettings('/fixture'), uiLanguage: 'zh' } },
  setup: () => localStorage.removeItem('dravion.accounts.providers.v1:fixture-local'),
  render: () => (
    <div className="bg-background p-6 text-foreground">
      <T3AgentProvidersPanel
        ownerKey="fixture-local"
        providers={SAMPLE_PROVIDERS}
        onRefresh={() => {}}
      />
    </div>
  )
})
