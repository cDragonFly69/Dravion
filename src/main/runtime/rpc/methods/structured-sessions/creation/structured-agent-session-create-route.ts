import type { AgentSessionExecutionLocation } from '../../../../../../shared/agent-session/lifecycle/agent-session-record'
import {
  isStructuredAgentSessionCreateRouteValid,
  type StructuredAgentSessionCreateParams
} from '../../../../../../shared/agent-session/lifecycle/operations/structured-agent-session-create'
import {
  AgentSessionRefusalError,
  agentSessionRefusalError,
  refuse
} from '../../../../../../shared/agent-session/failures/agent-session-wire-refusals'
import type { CcSwitchRouteBinding } from '../../../../../../shared/cc-switch/cc-switch-types'
import { isNativeLocalLocation } from '../../../../../../shared/execution-host/execution-host'
import { bindCcSwitchCliRouteOffMain } from '../../../../../cc-switch/cc-switch-route-worker-client'
import { seededPermissionMode } from '../../../../../../shared/native-chat/input/session-options/native-chat-session-option-defaults'
import { AGENT_CHAT_PERMISSION_MODE_OPTION_ID } from '../../../../../../shared/agent-launch/permissions/agent-chat-permission-mode-option-id'

export type StructuredAgentSessionCreateRouting = Pick<
  StructuredAgentSessionCreateParams,
  'agent' | 'ccSwitchRoute' | 'resumeFrom' | 'forkFrom' | 'optionsMode'
> & { ccSwitch?: CcSwitchRouteBinding; atRest?: boolean }

/** A launch may inherit options while only a model chosen for this chat counts as a pick. */
export function resolveStructuredAgentSessionCreateModel(
  request: Pick<StructuredAgentSessionCreateParams, 'options' | 'optionsMode'>,
  atRest: boolean,
  defaults: Readonly<Record<string, string>> | undefined
): { options?: Readonly<Record<string, string>>; modelPicked?: true } {
  const { options, optionsMode } = request
  if (!options) {
    return defaults ? { options: defaults } : {}
  }
  const overlays = atRest
    ? optionsMode !== 'replace-model-selection'
    : Object.keys(options).every((id) => id === AGENT_CHAT_PERMISSION_MODE_OPTION_ID)
  return {
    options: { ...(overlays ? defaults : seededPermissionMode(defaults)), ...options },
    ...(optionsMode === 'replace-model-selection' && options.model ? { modelPicked: true } : {})
  }
}

export function assertStructuredAgentSessionCreateRoute(
  params: StructuredAgentSessionCreateRouting
): void {
  if (
    !isStructuredAgentSessionCreateRouteValid(params) ||
    (params.ccSwitchRoute &&
      (params.ccSwitch ||
        params.atRest !== true ||
        params.optionsMode !== 'replace-model-selection'))
  ) {
    throw agentSessionRefusalError('agent_session_operation_invalid', {
      reason: 'requestMalformed'
    })
  }
}

export async function resolveStructuredAgentSessionCreateRoute(
  params: StructuredAgentSessionCreateRouting,
  resolved: { agent: string; location: AgentSessionExecutionLocation },
  options: Readonly<Record<string, string>> | undefined,
  recorded: boolean,
  bind = bindCcSwitchCliRouteOffMain
): Promise<CcSwitchRouteBinding | undefined> {
  const route = params.ccSwitchRoute
  if (!route) {
    return params.ccSwitch
  }
  assertStructuredAgentSessionCreateRoute(params)
  if (
    !isNativeLocalLocation(resolved.location) ||
    route.app !== resolved.agent ||
    route.model !== options?.model ||
    route.effort !== options?.effort
  ) {
    throw agentSessionRefusalError('agent_session_operation_invalid', {
      reason: 'requestMalformed'
    })
  }
  // The ledger replays the durable binding even if its provider was removed afterward.
  if (recorded) {
    return undefined
  }
  try {
    return await bind(route)
  } catch (error) {
    throw new AgentSessionRefusalError(
      refuse(
        'structured_agent_session_unsupported',
        { reason: 'hostUnsupported' },
        'The selected model route could not be resolved.'
      ),
      { cause: error }
    )
  }
}
