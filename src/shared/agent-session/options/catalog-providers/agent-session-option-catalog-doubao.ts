import type { AgentSessionModelOption } from '../model-catalog/agent-session-model-option'
import type { AgentSessionOptionCatalog } from './agent-session-option-catalog-types'

export const DOUBAO_CURRENT_MODEL = {
  id: 'app-current',
  label: '豆包 · 客户端当前模型',
  description: '具体模型请在豆包客户端中选择。此连接仅支持文本聊天。',
  isDefault: true,
  efforts: []
} satisfies AgentSessionModelOption

export const DOUBAO_SESSION_OPTION_CATALOG: AgentSessionOptionCatalog = {
  models: [{ ...DOUBAO_CURRENT_MODEL, options: [] }],
  modelApply: {},
  defaultModelIsCliDefault: true
}
