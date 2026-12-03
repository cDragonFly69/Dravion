import type { Session } from 'electron'
import { getProxySessionApplicationReadiness } from './proxy-settings'
import { observeSessionNetworkRequest } from './managed/network-desktop'

const observedSessions = new WeakSet<Session>()

/** Hold default-session requests until the newest app-wide proxy transition settles. */
export function installElectronProxyRequestGuard(
  proxySession: Session,
  source: 'app' | 'claude' = 'app'
): void {
  if (!observedSessions.has(proxySession)) {
    observedSessions.add(proxySession)
    proxySession.webRequest.onBeforeRedirect((details) =>
      observeSessionNetworkRequest(proxySession, source, 'onBeforeRedirect', details)
    )
    proxySession.webRequest.onCompleted((details) =>
      observeSessionNetworkRequest(proxySession, source, 'onCompleted', details)
    )
    proxySession.webRequest.onErrorOccurred((details) =>
      observeSessionNetworkRequest(proxySession, source, 'onErrorOccurred', details)
    )
  }
  proxySession.webRequest.onBeforeRequest((details, callback) => {
    const readiness = getProxySessionApplicationReadiness(proxySession)
    const answer = (ready: boolean): void => {
      if (ready) {
        observeSessionNetworkRequest(proxySession, source, 'onBeforeRequest', details)
      }
      callback(ready ? {} : { cancel: true })
    }
    if (typeof readiness === 'boolean') {
      answer(readiness)
    } else {
      void readiness.then(answer)
    }
  })
}
