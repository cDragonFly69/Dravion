import type {
  NetworkEntry,
  NetworkSnapshot,
  NetworkSource
} from '../../../shared/network/managed-network'

export const MAX_NETWORK_ENTRIES = 500
const MAX_OPEN_CONNECTIONS = 400
export type TrackedNetworkEntry = NetworkEntry & { bytesSent: number; bytesReceived: number }
/** Connection metadata only; URLs, headers and payloads never enter this store. */
export class NetworkMonitor {
  private readonly entries = new Map<string, NetworkEntry>()
  private sequence = 0
  start(
    source: NetworkSource,
    target: { host: string; port: number; protocol: string }
  ): TrackedNetworkEntry {
    if (
      [...this.entries.values()].filter(
        (entry) => entry.state === 'open' && entry.bytesSent !== null
      ).length >= MAX_OPEN_CONNECTIONS
    ) {
      throw new Error('Too many managed network connections.')
    }
    return this.create(source, target, 0)
  }
  observe(
    source: NetworkSource,
    target: { host: string; port: number; protocol: string }
  ): NetworkEntry {
    return this.create(source, target, null)
  }
  private create<T extends number | null>(
    source: NetworkSource,
    target: { host: string; port: number; protocol: string },
    bytes: T
  ): NetworkEntry & { bytesSent: T; bytesReceived: T } {
    const entry: NetworkEntry & { bytesSent: T; bytesReceived: T } = {
      id: String(++this.sequence),
      host: target.host,
      port: String(target.port),
      protocol: target.protocol,
      source,
      state: 'open',
      route: null,
      startedAt: Date.now(),
      bytesSent: bytes,
      bytesReceived: bytes
    }
    this.entries.set(entry.id, entry)
    while (this.entries.size > MAX_NETWORK_ENTRIES) {
      const oldest = [...this.entries.values()].find(
        (value) => value.state !== 'open' || value.bytesSent === null
      )
      if (!oldest) {
        break
      }
      this.entries.delete(oldest.id)
    }
    return entry
  }
  finish(entry: NetworkEntry, error?: string) {
    if (entry.endedAt !== undefined) {
      return
    }
    entry.endedAt = Date.now()
    entry.state = entry.route === 'blocked' ? 'blocked' : error ? 'failed' : 'completed'
    if (error) {
      entry.error = error
    }
  }
  snapshot(): NetworkSnapshot {
    return {
      entries: [...this.entries.values()].toReversed().map((entry) => ({ ...entry })),
      totalEntries: this.entries.size,
      scope: 'managed'
    }
  }
}
