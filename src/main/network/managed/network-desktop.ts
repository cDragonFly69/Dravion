import type { App } from 'electron'
import { join } from 'node:path'
import { NetworkService, type ManagedNetworkSource } from './network-service'
import {
  NetworkRequestObserver,
  type NetworkRequestEvent,
  type NetworkRequestDetails
} from './network-request-observer'
import { findSessionProxyApplicationState } from '../proxy-session-application-state'
import type { ProxySession } from '../electron-default-proxy-session'

type ObservedSession = ProxySession
const requestObservers = new WeakMap<ObservedSession, NetworkRequestObserver>()

export function observeSessionNetworkRequest(
  session: ObservedSession,
  source: 'app' | 'browser' | 'claude',
  event: NetworkRequestEvent,
  details: NetworkRequestDetails
): void {
  const network = desktopNetwork
  if (!network) {
    return
  }
  let observer = requestObservers.get(session)
  if (!observer) {
    observer = new NetworkRequestObserver(
      network.monitor,
      source,
      async (url) => {
        const revision = findSessionProxyApplicationState(session)?.tail
        const route = await session.resolveProxy(url)
        if (findSessionProxyApplicationState(session)?.tail !== revision) {
          throw Object.assign(new Error('Proxy policy changed during observation.'), {
            code: 'PROXY_POLICY_CHANGED'
          })
        }
        return route
      },
      () =>
        !(source === 'claude' ? network.claudeProxyMode !== 'inherit' : network.protectionActive)
    )
    requestObservers.set(session, observer)
  }
  observer.record(event, details)
}

export function closeSessionNetworkObservation(session: ObservedSession): void {
  requestObservers.get(session)?.close()
  requestObservers.delete(session)
}

let desktopNetwork: NetworkService | undefined

export function configureManagedNetworkDesktop(app: App, profileRoot: string): void {
  const network = new NetworkService(join(profileRoot, 'managed-network-settings.json'))
  desktopNetwork = network
  const claudeProtected = network.claudeProxyMode === 'proxy' || network.claudeProxyMode === 'auto'
  if (network.protectionActive || claudeProtected) {
    // Prevent QUIC UDP and WebRTC STUN from bypassing HTTP proxies in strict or Claude-protected modes.
    app.commandLine.appendSwitch('disable-quic')
    app.on('web-contents-created', (_, contents) => {
      contents.setWebRTCIPHandlingPolicy('disable_non_proxied_udp')
    })
  }
  if (network.protectionActive) {
    // Blink prefetch uses the process DNS resolver outside session proxy rules.
    app.commandLine.appendSwitch(
      'host-resolver-rules',
      'MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE [::1], EXCLUDE localhost, EXCLUDE *.localhost'
    )
  }
  app.once('will-quit', () => {
    void network.close().catch(() => console.error('[managed-network] Proxy shutdown failed'))
  })
}

export function getManagedNetwork(): NetworkService {
  if (!desktopNetwork) {
    throw new Error('Managed network is unavailable on this host.')
  }
  return desktopNetwork
}

export function isManagedNetworkProtectionActive(): boolean {
  return desktopNetwork?.protectionActive === true
}

export function protectedProxyEndpoint(
  source: Exclude<ManagedNetworkSource, 'claude'>
): string | undefined {
  return desktopNetwork?.protectionActive ? desktopNetwork.endpoint(source) : undefined
}

export function managedClaudeProxy(): { endpoint: string; strict: boolean } | undefined {
  if (!desktopNetwork || desktopNetwork.claudeProxyMode === 'inherit') {
    return undefined
  }
  return {
    endpoint: desktopNetwork.endpoint('claude'),
    strict:
      desktopNetwork.protectionActive ||
      desktopNetwork.claudeProxyMode === 'auto' ||
      desktopNetwork.claudeProxyMode === 'proxy'
  }
}
