import { join } from 'node:path'
import { KeyedJsonRowCache, parseKeyedJsonRows } from '../../sqlite/row-cache/keyed-json-row-cache'
import { nextRetryDelayMs } from '../../sqlite/row-cache/row-cache-failure'
import type { AgentModelCatalogEntry } from './agent-model-catalog-entry'
import { isRecord } from '../../../shared/agent-status/child-work/agent-status-child-work-value-guards'
import {
  parseAgentModelCatalogRows,
  serializeAgentModelCatalogRows
} from './agent-model-catalog-persistence-rows'

// Older catalogs lack serviceTiers and cannot safely construct Fast requests.
const SCHEMA_VERSION = 3
const SAVE_COALESCE_MS = 500
const MAX_RETRY_DELAY_MS = 60_000

export type AgentModelCatalogPersistence = {
  load: () => Promise<AgentModelCatalogEntry[]>
  /** Coalesce saves; failures leave the in-memory store authoritative. */
  save: (snapshot: () => readonly AgentModelCatalogEntry[]) => void
  /** Flush at quit because the delayed-save timer is unref'd. */
  flush: () => Promise<void>
}

/** Entries of an older build's file; bytes it cannot use (corrupt, other version) reject it. */
function legacyEntries(text: string): AgentModelCatalogEntry[] | null {
  const root: unknown = JSON.parse(text)
  if (!isRecord(root) || root.version !== SCHEMA_VERSION || !Array.isArray(root.entries)) {
    return null
  }
  return parseAgentModelCatalogRows(root.entries)
}

/** One row per catalog entry, so a save writes only the entries whose listing changed. */
export function createAgentModelCatalogFilePersistence(
  directory: string
): AgentModelCatalogPersistence {
  // Stored state or an older build's file could not be read: this session saves nothing,
  // leaving both for the next start. Rediscovery refills memory meanwhile.
  let cold = false
  const cache = new KeyedJsonRowCache(join(directory, 'agent-model-catalog.db'), {
    schemaVersion: SCHEMA_VERSION,
    // Earlier builds rewrote this whole file (megabytes) per change; it is imported once, then removed.
    legacyPath: join(directory, 'agent-model-catalog.json')
  })
  let pending: (() => readonly AgentModelCatalogEntry[]) | null = null
  let timer: ReturnType<typeof setTimeout> | null = null
  let retryDelayMs = SAVE_COALESCE_MS
  let rowKeys: string[] = []

  const schedule = (delayMs: number): void => {
    timer ??= setTimeout(flush, delayMs)
    timer.unref?.()
  }

  const flush = (): Promise<void> => {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    const snapshot = pending
    pending = null
    if (snapshot && !cold) {
      try {
        const rows = serializeAgentModelCatalogRows(snapshot(), rowKeys)
        cache.write(rows)
        rowKeys = rows.map(({ key }) => key)
        retryDelayMs = SAVE_COALESCE_MS
      } catch {
        // Optional bookkeeping (a lock elsewhere, a full disk): memory stays authoritative and
        // the latest snapshot is retried later unless a newer save replaces it.
        pending ??= snapshot
        retryDelayMs = nextRetryDelayMs(retryDelayMs, {
          minMs: SAVE_COALESCE_MS,
          maxMs: MAX_RETRY_DELAY_MS
        })
        schedule(retryDelayMs)
      }
    }
    return Promise.resolve()
  }

  return {
    async load() {
      const loaded = cache.load(legacyEntries)
      if (loaded.kind === 'unavailable') {
        cold = true
        return loaded.legacy ?? []
      }
      if (loaded.kind === 'rows') {
        rowKeys = loaded.rows.map(({ key }) => key)
        return parseAgentModelCatalogRows(parseKeyedJsonRows(loaded.rows).map(({ value }) => value))
      }
      try {
        // An older build's file is newer than the rows: save it now, which removes the file.
        const rows = serializeAgentModelCatalogRows(loaded.value)
        cache.write(rows, { importReceipt: loaded.receipt })
        rowKeys = rows.map(({ key }) => key)
      } catch {
        cold = true
      }
      return loaded.value
    },
    save(snapshot) {
      pending = snapshot
      schedule(SAVE_COALESCE_MS)
    },
    flush
  }
}
