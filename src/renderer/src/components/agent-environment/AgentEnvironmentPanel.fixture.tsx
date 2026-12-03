import { defineFixture } from '../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../shared/tavro-profiles/constants'
import type {
  AgentEnvironmentReport,
  AgentEnvironmentStatus,
  SystemEnvironmentRestore
} from '../../../../shared/agent-environment/agent-environment-types'
import { AgentEnvironmentPanel, type AgentEnvironmentPanelProps } from './AgentEnvironmentPanel'
import { AgentEnvironmentSystemChanges } from './AgentEnvironmentSystemChanges'

const checkedAt = Date.UTC(2026, 11, 1, 3, 30)
const normalReport: AgentEnvironmentReport = {
  id: 'fixture-claude-environment',
  agent: 'claude',
  checkedAt,
  platform: 'darwin',
  configurable: true,
  route: { kind: 'proxy', endpoint: 'http://127.0.0.1:7890' },
  checks: [
    { id: 'egress', status: 'ok', actual: '203.0.113.42 · US · Los Angeles' },
    { id: 'location', status: 'ok', actual: 'enabled' },
    { id: 'timezone', status: 'ok', actual: 'America/Los_Angeles' },
    { id: 'region', status: 'ok', actual: 'en_US' },
    { id: 'language', status: 'ok', actual: 'en-US' },
    {
      id: 'connectivity',
      status: 'ok',
      actual: 'api.anthropic.com · HTTP 401',
      detail: 'anonymousOnly'
    }
  ],
  changes: []
}
const mismatchReport: AgentEnvironmentReport = {
  ...normalReport,
  checks: normalReport.checks.map((check) => {
    if (check.id === 'timezone') {
      return {
        ...check,
        status: 'warning',
        actual: 'Asia/Shanghai',
        expected: 'America/Los_Angeles'
      }
    }
    if (check.id === 'region') {
      return { ...check, status: 'warning', actual: 'zh_CN', expected: 'en_US' }
    }
    if (check.id === 'language') {
      return { ...check, status: 'warning', actual: 'zh-Hans-CN', expected: 'en-US' }
    }
    return check
  }),
  changes: [
    { key: 'timezone', before: 'Asia/Shanghai', after: 'America/Los_Angeles' },
    { key: 'locale', before: 'zh_CN', after: 'en_US' },
    { key: 'languages', before: ['zh-Hans-CN', 'en-US'], after: ['en-US', 'zh-Hans-CN'] }
  ]
}
const recovery: SystemEnvironmentRestore = {
  id: 'fixture-restore',
  agent: 'claude',
  createdAt: checkedAt,
  phase: 'applied',
  changes: mismatchReport.changes,
  conflicts: []
}

function environmentFixture(
  status: AgentEnvironmentStatus,
  options: {
    width?: number
    language?: 'zh' | 'en'
    pending?: AgentEnvironmentPanelProps['pending']
    error?: string
    agent?: AgentEnvironmentPanelProps['agent']
  } = {}
) {
  return defineFixture({
    width: options.width ?? 688,
    store: {
      settings: { ...getDefaultSettings('/fixture'), uiLanguage: options.language ?? 'zh' }
    },
    render: () => (
      <div className="bg-background p-4">
        <AgentEnvironmentPanel
          agent={options.agent ?? 'claude'}
          hostName="Studio Mac"
          status={status}
          pending={options.pending ?? null}
          error={options.error ?? null}
          onCheck={() => {}}
          onReload={() => {}}
          onApply={() => {}}
          onRestore={() => {}}
        />
      </div>
    )
  })
}

export const normal = environmentFixture({ report: normalReport, restore: null })
export const inconsistent = environmentFixture({ report: mismatchReport, restore: null })
export const restore = environmentFixture({ report: normalReport, restore: recovery })
export const otherAgentRestore = environmentFixture(
  { report: { ...normalReport, agent: 'codex' }, restore: recovery },
  { agent: 'codex' }
)
export const conflicts = environmentFixture(
  {
    report: null,
    restore: { ...recovery, phase: 'restoring', conflicts: ['timezone', 'languages'] }
  },
  { error: '部分系统设置在配置后已被修改。已还原可安全恢复的字段，其余修改保留。' }
)
export const narrow = environmentFixture({ report: mismatchReport, restore: null }, { width: 320 })
export const narrowEnglishRestore = environmentFixture(
  { report: null, restore: recovery },
  { width: 320, language: 'en' }
)
export const authorizing = environmentFixture(
  { report: mismatchReport, restore: null },
  { pending: 'applying' }
)
export const unavailable = environmentFixture({
  report: {
    ...normalReport,
    route: { kind: 'unresolved' },
    checks: normalReport.checks.map((check) => ({
      ...check,
      status: 'unavailable',
      actual: null,
      detail: '请求超时，无法读取此项。'
    }))
  },
  restore: null
})
export const damagedCache = environmentFixture({
  report: null,
  reportError: '已保存的检测结果无法读取，请重新检测。',
  restore: recovery
})

function changesFixture(status: AgentEnvironmentStatus, width = 688, language: 'zh' | 'en' = 'zh') {
  return defineFixture({
    width,
    store: { settings: { ...getDefaultSettings('/fixture'), uiLanguage: language } },
    render: () => (
      <div className="@container">
        <AgentEnvironmentSystemChanges
          agent="claude"
          hostName="Studio Mac"
          status={status}
          disabled={false}
          onApply={() => {}}
          onRestore={() => {}}
        />
      </div>
    )
  })
}

export const changePreview = changesFixture({ report: mismatchReport, restore: null })
export const narrowChangePreview = changesFixture({ report: mismatchReport, restore: null }, 320)
export const narrowRestoreAction = changesFixture({ report: null, restore: recovery }, 320, 'en')
