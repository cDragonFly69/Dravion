import type { AgentSessionModelOption } from '../../../shared/agent-session/options/model-catalog/agent-session-model-option'
import type { AgentModelCatalogEntry } from './agent-model-catalog-entry'
import { keepsRicherAgentModelListing } from '../../../shared/agent-session/options/model-catalog/agent-model-catalog-ownership'

export const AGENT_MODEL_CATALOG_RELIST_MS = 24 * 60 * 60 * 1000

/** Durable directory observations; these rows establish no account entitlement. */
export type SeenAgentModelRows = {
  models: AgentSessionModelOption[]
  relistAfter?: number
  inputStamp?: string
}

/** Short listings retain previously observed rows until a complete directory replaces them. */
export function seenAgentModelRows(
  agent: string,
  previous: SeenAgentModelRows | undefined,
  listed: readonly AgentSessionModelOption[],
  source: 'discovery' | 'live',
  inputStamp?: string
): SeenAgentModelRows | undefined {
  if (!keepsRicherAgentModelListing(agent)) {
    return undefined
  }
  const seen = previous?.models ?? []
  const relistAfter = previous?.relistAfter
  const stamp = inputStamp ?? previous?.inputStamp
  return {
    models:
      source === 'discovery' && listed.length >= seen.length
        ? [...listed]
        : [...seen.filter((row) => !listed.some((model) => model.id === row.id)), ...listed],
    ...(relistAfter !== undefined ? { relistAfter } : {}),
    ...(stamp !== undefined ? { inputStamp: stamp } : {})
  }
}

/** The earliest time a write after `previous` may carry. */
export function seenRowsTiebreak(
  agent: string,
  previous: AgentModelCatalogEntry | undefined
): number {
  return keepsRicherAgentModelListing(agent) && previous ? previous.fetchedAt + 1 : -Infinity
}

/** The entry with `seen`: its listings' rows, then the seen rows they lack. */
export function withSeenRows(
  entry: AgentModelCatalogEntry | null,
  seen: SeenAgentModelRows | undefined
): AgentModelCatalogEntry | null {
  if (!entry || !seen) {
    return entry
  }
  const missing = seen.models.filter((row) => !entry.models.some((model) => model.id === row.id))
  return {
    ...entry,
    models: [...entry.models, ...missing.map((row) => ({ ...row, isDefault: false }))],
    seen
  }
}
