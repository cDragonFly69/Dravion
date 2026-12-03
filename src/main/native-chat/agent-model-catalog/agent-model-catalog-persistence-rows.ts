import type { KeyedJsonRow } from '../../sqlite/row-cache/keyed-json-row-cache'
import type { AgentSessionOptionChoice } from '../../../shared/agent-session/agent-session-wire'
import type { AgentSessionModelOption } from '../../../shared/agent-session/options/model-catalog/agent-session-model-option'
import {
  agentModelCatalogEntry,
  serializedAgentModelCatalogListing,
  type AgentModelCatalogEntry,
  type AgentModelCatalogListing
} from './agent-model-catalog-entry'
import { AgentModelCatalogInternPool } from './agent-model-catalog-intern'
import { isStructuredAgentId } from '../../../shared/agent-session/lifecycle/provider-handles/agent-session-provider-handle-encoding'
import { isRecord } from '../../../shared/agent-status/child-work/agent-status-child-work-value-guards'
import { keepsRicherAgentModelListing } from '../../../shared/agent-session/options/model-catalog/agent-model-catalog-ownership'
import { withSeenRows, type SeenAgentModelRows } from './agent-model-catalog-seen-rows'
import { stableJson } from '../../../shared/workspace-layout/persistence/workspace-layout-load-report'

function asRecord(value: unknown): Record<string, unknown> | null {
  return isRecord(value) ? value : null
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null
}

function parseChoice(value: unknown): AgentSessionOptionChoice | null {
  const row = asRecord(value)
  const choice = text(row?.value)
  const label = text(row?.label)
  if (!choice || !label) {
    return null
  }
  const description = text(row?.description)
  return { value: choice, label, ...(description ? { description } : {}) }
}

function parseModel(value: unknown): AgentSessionModelOption | null {
  const row = asRecord(value)
  const id = text(row?.id)
  const label = text(row?.label)
  if (!row || !id || !label || !Array.isArray(row.efforts)) {
    return null
  }
  const efforts = row.efforts.map(parseChoice)
  if (efforts.some((effort) => effort === null)) {
    return null
  }
  const serviceTiers = Array.isArray(row.serviceTiers)
    ? row.serviceTiers
        .map(parseChoice)
        .filter((tier): tier is AgentSessionOptionChoice => tier !== null)
    : undefined
  const description = text(row.description)
  const defaultEffort = text(row.defaultEffort)
  const resolvedModel = text(row.resolvedModel)
  return {
    id,
    label,
    ...(resolvedModel ? { resolvedModel } : {}),
    ...(row.effortsKnown === false ? { effortsKnown: false as const } : {}),
    ...(description ? { description } : {}),
    isDefault: row.isDefault === true,
    ...(defaultEffort ? { defaultEffort } : {}),
    efforts: efforts.filter((effort): effort is AgentSessionOptionChoice => effort !== null),
    ...(typeof row.supportsFastMode === 'boolean'
      ? { supportsFastMode: row.supportsFastMode }
      : {}),
    ...(typeof row.defaultFastMode === 'boolean' ? { defaultFastMode: row.defaultFastMode } : {}),
    ...(typeof row.supportsAutoMode === 'boolean'
      ? { supportsAutoMode: row.supportsAutoMode }
      : {}),
    ...(serviceTiers ? { serviceTiers } : {}),
    ...(Array.isArray(row.chatEfforts)
      ? {
          chatEfforts: row.chatEfforts
            .map(parseChoice)
            .filter((choice): choice is AgentSessionOptionChoice => choice !== null)
        }
      : {})
  }
}

function parseListing(
  value: unknown,
  pool: AgentModelCatalogInternPool
): AgentModelCatalogListing | null {
  const row = asRecord(value)
  if (
    !row ||
    (row.origin !== 'live-session' && row.origin !== 'probe') ||
    typeof row.at !== 'number' ||
    !Number.isFinite(row.at) ||
    !Array.isArray(row.models) ||
    row.models.length === 0
  ) {
    return null
  }
  const models = row.models.map(parseModel)
  if (models.some((model) => model === null)) {
    return null
  }
  const support = asRecord(row.fastModeSupport)
  const supported = support?.supported
  const supportReason = text(support?.reason)
  return {
    models: pool.internModelList(
      models.filter((model): model is AgentSessionModelOption => model !== null)
    ),
    ...(typeof supported === 'boolean'
      ? {
          fastModeSupport: {
            supported,
            ...(supportReason ? { reason: supportReason } : {})
          }
        }
      : {}),
    origin: row.origin,
    at: row.at,
    ...(row.complete === true ? { complete: true } : {})
  }
}

function parseSeenRows(
  value: unknown,
  pool: AgentModelCatalogInternPool
): SeenAgentModelRows | undefined {
  const row = asRecord(value)
  if (!row || !Array.isArray(row.models) || row.models.length === 0) {
    return undefined
  }
  const models = row.models.map(parseModel)
  if (models.some((model) => model === null)) {
    return undefined
  }
  return {
    models: pool.internModelList(
      models.filter((model): model is AgentSessionModelOption => model !== null)
    ),
    ...(typeof row.relistAfter === 'number' && Number.isFinite(row.relistAfter)
      ? { relistAfter: row.relistAfter }
      : {}),
    ...(typeof row.inputStamp === 'string' ? { inputStamp: row.inputStamp } : {})
  }
}

/** Reject incompatible rows rather than trusting persisted schema shapes. */
function parseEntry(
  value: unknown,
  pool: AgentModelCatalogInternPool
): AgentModelCatalogEntry | null {
  const row = asRecord(value)
  if (!row || !isStructuredAgentId(row.agent) || typeof row.fingerprint !== 'string') {
    return null
  }
  const entry =
    row.agent === 'claude' || row.agent === 'codex'
      ? agentModelCatalogEntry(
          row.agent,
          row.fingerprint,
          parseListing(row.discovered, pool) ?? parseListing(row.live, pool),
          null,
          null
        )
      : (() => {
          const configured = asRecord(row.configured)
          const configuredModelId = text(configured?.modelId)
          const configuredEffort = text(configured?.effort)
          const sameModelIds = Array.isArray(configured?.sameModelIds)
            ? configured.sameModelIds.filter((id): id is string => typeof id === 'string')
            : []
          return agentModelCatalogEntry(
            row.agent,
            row.fingerprint,
            parseListing(row.discovered, pool),
            parseListing(row.live, pool),
            configuredModelId && typeof configured?.at === 'number'
              ? {
                  modelId: configuredModelId,
                  ...(sameModelIds.length > 0 ? { sameModelIds } : {}),
                  ...(configuredEffort ? { effort: configuredEffort } : {}),
                  at: configured.at
                }
              : null
          )
        })()
  const restored = withSeenRows(
    entry,
    keepsRicherAgentModelListing(row.agent) ? parseSeenRows(row.seen, pool) : undefined
  )
  return restored ? { ...restored, models: pool.internModelList(restored.models) } : null
}

// Persist source listings/default facts; derive the merged view on load.
function persistedEntry(entry: AgentModelCatalogEntry): unknown {
  return {
    agent: entry.agent,
    fingerprint: entry.fingerprint,
    discovered: serializedAgentModelCatalogListing(entry.discovered),
    live: serializedAgentModelCatalogListing(entry.live),
    ...(entry.configured ? { configured: entry.configured } : {}),
    ...(entry.seen && keepsRicherAgentModelListing(entry.agent)
      ? {
          seen: {
            models: entry.seen.models.map(
              ({ declaredDefaultEffort: _declaration, ...model }) => model
            ),
            inputStamp: entry.seen.inputStamp
          }
        }
      : {})
  }
}

export function parseAgentModelCatalogRows(values: readonly unknown[]): AgentModelCatalogEntry[] {
  const pool = new AgentModelCatalogInternPool()
  const checks = new Map<string, number>()
  for (const value of values) {
    const row = asRecord(value)
    if (
      row?.kind === 'directory-check' &&
      row.agent === 'antigravity' &&
      typeof row.fingerprint === 'string' &&
      typeof row.relistAfter === 'number' &&
      Number.isFinite(row.relistAfter)
    ) {
      checks.set(row.fingerprint, row.relistAfter)
    }
  }
  return values
    .map((value) => parseEntry(value, pool))
    .filter((entry): entry is AgentModelCatalogEntry => entry !== null)
    .map((entry) => {
      const relistAfter = checks.get(entry.fingerprint)
      return entry.agent === 'antigravity' && entry.seen && relistAfter !== undefined
        ? { ...entry, seen: { ...entry.seen, relistAfter } }
        : entry
    })
}

function catalogRow(entry: AgentModelCatalogEntry): KeyedJsonRow {
  return {
    key: `${entry.agent}\u0000${entry.fingerprint}`,
    json: stableJson(persistedEntry(entry))
  }
}

export function serializeAgentModelCatalogRows(
  entries: readonly AgentModelCatalogEntry[],
  previousKeys: readonly string[] = []
): KeyedJsonRow[] {
  const rows = new Map(
    entries
      .flatMap((entry) => [
        catalogRow(entry),
        ...(entry.seen?.relistAfter !== undefined && keepsRicherAgentModelListing(entry.agent)
          ? [
              {
                key: `${entry.agent}\u0000${entry.fingerprint}\u0000check`,
                json: JSON.stringify({
                  kind: 'directory-check',
                  agent: entry.agent,
                  fingerprint: entry.fingerprint,
                  relistAfter: entry.seen.relistAfter
                })
              }
            ]
          : [])
      ])
      .map((row) => [row.key, row])
  )
  const ordered: KeyedJsonRow[] = []
  // Stable row positions keep LRU reads and newly added accounts from rewriting other rows.
  for (const key of previousKeys) {
    const row = rows.get(key)
    if (row) {
      ordered.push(row)
      rows.delete(key)
    }
  }
  return [...ordered, ...rows.values()]
}
