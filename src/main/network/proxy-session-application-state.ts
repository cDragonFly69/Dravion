import type { ElectronProxyCredentials } from './electron-proxy-credentials'
import type { ProxySession } from './electron-default-proxy-session'
import type { ProxyApplyResult } from './proxy-policy-resolution'

export type SessionProxyApplicationState = {
  appliedKey: string | null
  settledKey: string | null
  appliedResult: Extract<ProxyApplyResult, { source: 'settings' | 'env' }> | null
  credentials: ElectronProxyCredentials | null
  tail: Promise<unknown>
  readiness: 'ready' | 'pending' | 'failed'
  retired: boolean
}

const sessionProxyApplications = new WeakMap<ProxySession, SessionProxyApplicationState>()

export function findSessionProxyApplicationState(
  proxySession: ProxySession
): SessionProxyApplicationState | undefined {
  return sessionProxyApplications.get(proxySession)
}

export function getSessionProxyApplicationState(
  proxySession: ProxySession
): SessionProxyApplicationState {
  let state = sessionProxyApplications.get(proxySession)
  if (!state) {
    state = {
      appliedKey: null,
      settledKey: null,
      appliedResult: null,
      credentials: null,
      tail: Promise.resolve(),
      readiness: 'ready',
      retired: false
    }
    sessionProxyApplications.set(proxySession, state)
  }
  return state
}
