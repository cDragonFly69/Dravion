import type { AgentDetectionTarget } from '@/lib/agent-session/launch/inventory/useDetectedAgents'
import { getAgentLabel } from '@/lib/agent-catalog/agent-catalog'
import {
  AGENT_ENVIRONMENT_AGENTS,
  type AgentEnvironmentAgent
} from '../../../../shared/agent-environment/agent-environment-types'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'

export function isEnvironmentAgent(agent: string | undefined): agent is AgentEnvironmentAgent {
  return AGENT_ENVIRONMENT_AGENTS.some((supported) => supported === agent)
}

export function environmentAgentLabel(agent: AgentEnvironmentAgent): string {
  return agent === 'gemini' ? 'Gemini' : getAgentLabel(agent)
}

export function environmentTargetForDetection(
  target: AgentDetectionTarget
): RuntimeClientTarget | null {
  if (target.kind === 'runtime') {
    return { kind: 'environment', environmentId: target.environmentId }
  }
  return target.kind === 'local' && !target.contextKey ? { kind: 'local' } : null
}
