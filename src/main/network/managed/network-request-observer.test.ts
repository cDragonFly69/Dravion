import { expect, test } from 'vitest'
import { NetworkMonitor } from './network-monitor'
import { NetworkRequestObserver, parseSessionProxyRoute } from './network-request-observer'

test('route metadata removes credentials and never turns a PAC fallback chain into an observed exit', () => {
  expect(parseSessionProxyRoute('PROXY fixture-user:fixture-password@127.0.0.1:7890')).toEqual({
    route: 'proxy',
    proxyEndpoint: 'http://127.0.0.1:7890'
  })
  expect(parseSessionProxyRoute('SOCKS5 [::1]:1080; DIRECT')).toEqual({
    route: null,
    routeCandidates: ['socks5://[::1]:1080', 'DIRECT']
  })
  expect(parseSessionProxyRoute('DIRECT')).toEqual({ route: 'direct' })
  expect(() => parseSessionProxyRoute('PROXY 127.0.0.1:7890/private?token=fixture')).toThrow()
  expect(() => parseSessionProxyRoute('')).toThrow()
})

test('redirects, cache hits and a retired session cannot receive another request’s delayed route', async () => {
  const monitor = new NetworkMonitor()
  const answers = new Map<string, (route: string) => void>()
  const observer = new NetworkRequestObserver(
    monitor,
    'app',
    (url) => new Promise((resolve) => answers.set(new URL(url).host, resolve)),
    () => true
  )
  const first = { id: 1, url: 'https://first.example/private?token=fixture-secret' }
  const second = { id: 1, url: 'https://second.example/private' }
  const cached = { id: 2, url: 'https://cached.example/private' }
  observer.record('onBeforeRequest', first)
  observer.record('onBeforeRedirect', first)
  observer.record('onBeforeRequest', second)
  observer.record('onBeforeRequest', cached)
  observer.record('onCompleted', { ...cached, fromCache: true })
  await Promise.resolve()
  answers.get('second.example')!('PROXY 127.0.0.1:7890')
  answers.get('cached.example')!('PROXY 127.0.0.1:7890')
  await new Promise<void>((resolve) => setImmediate(resolve))
  observer.record('onCompleted', second)
  observer.close()
  answers.get('first.example')!('DIRECT')
  await new Promise<void>((resolve) => setImmediate(resolve))
  const snapshot = monitor.snapshot()
  expect(snapshot.entries).toMatchObject([
    {
      host: 'cached.example',
      route: null,
      fromCache: true,
      state: 'completed',
      bytesSent: null,
      bytesReceived: null
    },
    {
      host: 'second.example',
      route: 'proxy',
      proxyEndpoint: 'http://127.0.0.1:7890',
      routeEvidence: 'session',
      state: 'completed'
    },
    { host: 'first.example', route: null, state: 'completed' }
  ])
  expect(JSON.stringify(snapshot)).not.toMatch(/fixture-secret|private|token/)
  expect(snapshot.entries[0]).not.toHaveProperty('proxyEndpoint')
})

test('passive observation is bounded and cannot evict or exhaust live managed connections', () => {
  const monitor = new NetworkMonitor()
  const managed = monitor.start('executor', {
    host: 'agent.example',
    port: 443,
    protocol: 'CONNECT'
  })
  for (let index = 0; index < 600; index += 1) {
    monitor.observe('app', { host: 'app.example', port: 443, protocol: 'HTTPS' })
  }
  expect(monitor.snapshot().entries).toHaveLength(500)
  expect(monitor.snapshot().entries.find((entry) => entry.id === managed.id)).toEqual(managed)
  expect(() =>
    monitor.start('executor', { host: 'next.example', port: 443, protocol: 'CONNECT' })
  ).not.toThrow()
  expect(monitor.snapshot().entries).toHaveLength(500)
})
