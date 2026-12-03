import { getAgentSessionOptionLaunchCatalog } from '../../../../../../../shared/agent-session/options/agent-session-option-catalog'
import { routedReasoningChoices } from './native-chat-model-settings'
import type {
  SessionOptionSelectChoice,
  SessionOptionDescriptor
} from '../../../../../../../shared/native-chat/input/native-chat-session-options'
import {
  isCcSwitchEffort,
  type CcSwitchApp,
  type CcSwitchModel,
  type CcSwitchProvider
} from '../../../../../../../shared/cc-switch/cc-switch-types'

export function nativeChatModelRoute(
  model: string,
  provider: CcSwitchProvider,
  app: CcSwitchApp,
  descriptor: SessionOptionDescriptor,
  options: readonly SessionOptionDescriptor[],
  effort?: unknown,
  officialModel?: CcSwitchModel
) {
  const configuredModel = provider.models.find((entry) => entry.id === model)
  const sourceModel =
    provider.authentication === 'api' && !configuredModel?.reasoningConfigured
      ? undefined
      : (officialModel ?? configuredModel)
  const allowEffort =
    isCcSwitchEffort(effort) &&
    routedReasoningChoices(
      model,
      sourceModel,
      descriptor,
      options.find((option) => option.id === 'effort'),
      provider.authentication !== 'api'
    ).some((choice) => choice.value === effort)
  return { app, providerId: provider.id, model, ...(allowEffort ? { effort } : {}) }
}

export function nativeChatRouteModelChoices(
  current: readonly SessionOptionSelectChoice[],
  client?: CcSwitchApp
) {
  const choices = new Map(
    current.filter((choice) => !client || !choice.unlisted).map((choice) => [choice.value, choice])
  )
  for (const app of client ? [client] : (['codex', 'claude'] as const)) {
    for (const model of getAgentSessionOptionLaunchCatalog(app)?.models ?? []) {
      if (!choices.has(model.id)) {
        choices.set(model.id, {
          value: model.id,
          label: model.label,
          description: model.description
        })
      }
    }
  }
  return [...choices.values()]
}
