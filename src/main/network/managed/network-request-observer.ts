import type { NetworkEntry, NetworkSource } from '../../../shared/network/managed-network'
import { MAX_NETWORK_ENTRIES, type NetworkMonitor } from './network-monitor'
import { normalizeHost, safeNetworkError } from './network-policy'

type ResolvedRoute = Pick<NetworkEntry, 'route' | 'proxyEndpoint' | 'routeCandidates'>
const PROXY_SCHEMES: Record<string, string> = {
  PROXY: 'http',
  HTTPS: 'https',
  SOCKS: 'socks4',
  SOCKS4: 'socks4',
  SOCKS5: 'socks5'
}

/** A PAC list is a set of possible routes, never evidence that its first member was used. */
export function parseSessionProxyRoute(result: string): ResolvedRoute {
  const candidates = result
    .split(';')
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => {
      if (value === 'DIRECT') {
        return value
      }
      const match = /^(PROXY|HTTPS|SOCKS|SOCKS4|SOCKS5)\s+(\S+)$/.exec(value)
      if (!match) {
        throw new Error('Unrecognized proxy resolution.')
      }
      const url = new URL(`${PROXY_SCHEMES[match[1]!]!}://${match[2]}`)
      if (
        !url.hostname ||
        (url.port && Number(url.port) < 1) ||
        (url.pathname && url.pathname !== '/') ||
        url.search ||
        url.hash
      ) {
        throw new Error('Invalid proxy endpoint.')
      }
      // Construct from host fields so credentials can never enter IPC or the connection list.
      return `${url.protocol}//${url.host}`
    })
  if (candidates.length === 0) {
    throw new Error('No proxy resolution was returned.')
  }
  if (candidates.length > 1) {
    return { route: null, routeCandidates: candidates }
  }
  return candidates[0] === 'DIRECT'
    ? { route: 'direct' }
    : { route: 'proxy', proxyEndpoint: candidates[0] }
}

export type NetworkRequestDetails = { id: number; url: string; fromCache?: boolean; error?: string }
export type NetworkRequestEvent =
  | 'onBeforeRequest'
  | 'onBeforeRedirect'
  | 'onCompleted'
  | 'onErrorOccurred'

export class NetworkRequestObserver {
  private readonly pending = new Map<number, NetworkEntry>()
  private generation = 0

  constructor(
    private readonly monitor: NetworkMonitor,
    private readonly source: NetworkSource,
    private readonly resolveProxy: (url: string) => Promise<string>,
    private readonly shouldObserve: () => boolean
  ) {}

  record(event: NetworkRequestEvent, details: NetworkRequestDetails): void {
    if (event === 'onBeforeRequest') {
      this.begin(details)
      return
    }
    const entry = this.pending.get(details.id)
    if (!entry) {
      return
    }
    this.pending.delete(details.id)
    if (details.fromCache) {
      entry.fromCache = true
      entry.route = null
      delete entry.proxyEndpoint
      delete entry.routeCandidates
      delete entry.routeEvidence
      delete entry.routeError
    }
    const error =
      event === 'onErrorOccurred'
        ? safeNetworkError({ code: details.error?.replace(/^net::/, '') })
        : undefined
    this.monitor.finish(entry, error)
  }

  close(): void {
    this.generation += 1
    for (const entry of this.pending.values()) {
      this.monitor.finish(entry, 'Request observation ended with the browser session.')
    }
    this.pending.clear()
  }

  private begin(details: NetworkRequestDetails): void {
    const previous = this.pending.get(details.id)
    if (previous) {
      this.monitor.finish(previous)
    }
    this.pending.delete(details.id)
    if (!this.shouldObserve()) {
      return
    }
    let url: URL
    try {
      url = new URL(details.url)
    } catch {
      return
    }
    if (!['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol)) {
      return
    }
    const entry = this.monitor.observe(this.source, {
      host: normalizeHost(url.hostname),
      port: Number(url.port || (url.protocol === 'https:' || url.protocol === 'wss:' ? 443 : 80)),
      protocol: url.protocol.slice(0, -1).toUpperCase()
    })
    this.pending.set(details.id, entry)
    while (this.pending.size > MAX_NETWORK_ENTRIES) {
      const oldest = this.pending.entries().next().value!
      this.monitor.finish(oldest[1], 'Request observation limit reached.')
      this.pending.delete(oldest[0])
    }
    // Do not delay, reroute, consume the body or retain a request URL for monitoring.
    void this.resolveRoute(entry, url.href, this.generation)
  }

  private async resolveRoute(entry: NetworkEntry, url: string, generation: number): Promise<void> {
    try {
      const result = await this.resolveProxy(url)
      if (generation !== this.generation || entry.fromCache) {
        return
      }
      Object.assign(entry, parseSessionProxyRoute(result), { routeEvidence: 'session' })
    } catch (error) {
      if (generation === this.generation && !entry.fromCache) {
        entry.routeError = safeNetworkError(error)
      }
    }
  }
}
