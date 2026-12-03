import {
  isAgentSessionLaunchEnv,
  isAgentSessionOptions
} from '../../../../shared/agent-session/lifecycle/agent-session-record'
import { isAgentSessionLaunchArgs } from '../../../../shared/agent-session/lifecycle/records/agent-session-launch-args'
import { isCcSwitchRouteBinding } from '../../../../shared/cc-switch/cc-switch-types'
import { isNativeLocalLocation } from '../../../../shared/execution-host/execution-host'
import type { AgentSessionReserveRequest } from './agent-session-reservation-admission'

export function validateAgentSessionReservationInput(request: AgentSessionReserveRequest): void {
  if (
    request.ccSwitch &&
    (!isCcSwitchRouteBinding(request.ccSwitch, request.provider) ||
      !isNativeLocalLocation(request.location) ||
      request.expectedFence !== null ||
      request.ccSwitch.route.model !== request.options?.model ||
      request.ccSwitch.route.effort !== request.options?.effort)
  ) {
    throw new Error('agent_session_api_route_invalid')
  }
  if (request.launchEnv && !isAgentSessionLaunchEnv(request.launchEnv)) {
    throw new Error('agent_session_launch_env_invalid')
  }
  if (request.launchArgs && !isAgentSessionLaunchArgs(request.launchArgs)) {
    throw new Error('agent_session_launch_args_invalid')
  }
  if (request.options && !isAgentSessionOptions(request.options)) {
    throw new Error('agent_session_options_invalid')
  }
}
