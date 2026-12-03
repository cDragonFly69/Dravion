import { z } from 'zod'
import { AGENT_ENVIRONMENT_AGENTS } from '../../agent-environment/agent-environment-types'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'

export const AgentEnvironmentParams = lazyZodSchema(() =>
  z.strictObject({ agent: z.enum(AGENT_ENVIRONMENT_AGENTS) })
)

export const AgentEnvironmentApplyParams = lazyZodSchema(() =>
  z.strictObject({ agent: z.enum(AGENT_ENVIRONMENT_AGENTS), reportId: z.uuid() })
)

export const AgentEnvironmentRestoreParams = lazyZodSchema(() =>
  z.strictObject({ agent: z.enum(AGENT_ENVIRONMENT_AGENTS), id: z.uuid() })
)
