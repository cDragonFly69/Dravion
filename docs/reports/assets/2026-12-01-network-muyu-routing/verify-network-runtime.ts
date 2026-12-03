import assert from 'node:assert/strict'
import { createServer, type Server } from 'node:http'
import { connect } from 'node:net'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { app, session } from 'electron'
import { configureManagedNetworkDesktop, getManagedNetwork } from '../../../../src/main/network/managed/network-desktop'
import { installElectronProxyRequestGuard } from '../../../../src/main/network/electron-proxy-request-guard'
import { applyProxySettingsToSession } from '../../../../src/main/network/proxy-settings'
import { installBrowserSessionRequestGate, removeBrowserSessionRequestGate } from '../../../../src/main/browser/sessions/requests/browser-session-request-gate'
import { installBrowserSessionRequestLifecycle, removeBrowserSessionRequestLifecycle } from '../../../../src/main/browser/sessions/requests/browser-session-request-decisions'

const profile = process.env.NETWORK_FIXTURE_PROFILE!
const evidence = process.env.NETWORK_FIXTURE_EVIDENCE!
assert.equal(process.env.TAVRO_BACKGROUND_LAUNCH, '1')
app.setPath('userData', profile)
if (process.platform === 'darwin') app.setActivationPolicy('prohibited')
configureManagedNetworkDesktop(app, profile)
const result: Record<string, unknown> = { syntheticOnly: true, windowsCreated: 0, passed: false }
const servers: Server[] = []
const sockets = new Set<import('node:net').Socket>()
async function listen(server: Server): Promise<number> {
  servers.push(server)
  server.on('connection', (socket) => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  return address.port
}
async function waitFor(predicate: () => boolean): Promise<void> {
  const expires = Date.now() + 3000
  while (!predicate()) {
    assert.ok(Date.now() < expires, 'Network record did not settle')
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
}

void (async () => {
  let browser: Electron.Session | undefined
  let failure: unknown
  try {
    await app.whenReady()
    const network = getManagedNetwork()
    let directHits = 0
    let proxyHits = 0
    const destination = createServer((_request, response) => {
      directHits += 1
      response.writeHead(200, { 'cache-control': 'no-store' }).end('destination fixture')
    })
    const destinationPort = await listen(destination)
    const proxy = createServer((request, response) => {
      proxyHits += 1
      assert.ok(request.url?.startsWith('http://destination.example/'))
      if (request.url === 'http://destination.example/redirect') {
        response.writeHead(302, { location: 'http://destination.example/redirected' }).end()
        return
      }
      response.writeHead(200, { 'cache-control': 'no-store' }).end('proxy fixture')
    })
    proxy.on('connect', (request, socket, head) => {
      assert.equal(request.url, 'destination.example:80')
      const upstream = connect(destinationPort, '127.0.0.1', () => {
        socket.write('HTTP/1.1 200 Connection Established\r\n\r\n')
        if (head.length) upstream.write(head)
        socket.pipe(upstream)
        upstream.pipe(socket)
      })
      upstream.on('error', () => socket.destroy())
      socket.on('close', () => upstream.destroy())
    })
    const proxyPort = await listen(proxy)
    const proxyUrl = `http://127.0.0.1:${proxyPort}`
    const defaultSession = session.defaultSession
    installElectronProxyRequestGuard(defaultSession)
    await defaultSession.setProxy({ mode: 'direct' })
    const directUrl = `http://127.0.0.1:${destinationPort}/private?token=fixture-secret`
    assert.equal(await (await defaultSession.fetch(directUrl)).text(), 'destination fixture')
    await waitFor(() => network.snapshot().entries.some((entry) => entry.state === 'completed' && entry.route === 'direct'))
    await applyProxySettingsToSession(defaultSession, { httpProxyUrl: proxyUrl, httpProxyBypassRules: '<-loopback>' })
    assert.equal(await (await defaultSession.fetch('http://destination.example/private?token=fixture-secret')).text(), 'proxy fixture')
    await waitFor(() => network.snapshot().entries.some((entry) => entry.source === 'app' && entry.host === 'destination.example' && entry.state === 'completed' && entry.proxyEndpoint === proxyUrl))
    browser = session.fromPartition('network-fixture-browser', { cache: false })
    installBrowserSessionRequestGate(browser)
    await applyProxySettingsToSession(browser, { httpProxyUrl: proxyUrl, httpProxyBypassRules: '<-loopback>' })
    assert.equal(await (await browser.fetch('http://destination.example/browser')).text(), 'proxy fixture')
    await waitFor(() => network.snapshot().entries.some((entry) => entry.source === 'browser' && entry.state === 'completed' && entry.proxyEndpoint === proxyUrl))
    installBrowserSessionRequestLifecycle(browser)
    removeBrowserSessionRequestLifecycle(browser)
    assert.equal(await (await browser.fetch('http://destination.example/redirect')).text(), 'proxy fixture')
    await waitFor(() => network.snapshot().entries.filter((entry) => entry.source === 'browser' && entry.state === 'completed' && entry.proxyEndpoint === proxyUrl).length === 3)
    await network.saveSettings({ revision: 0, settings: { ...network.settingsSnapshot().settings, claudeProxy: { mode: 'proxy', url: proxyUrl } } })
    const claude = session.fromPartition('network-fixture-claude', { cache: false })
    installElectronProxyRequestGuard(claude, 'claude')
    await claude.setProxy({ mode: 'fixed_servers', proxyRules: network.endpoint('claude'), proxyBypassRules: '<-loopback>' })
    assert.equal(await (await claude.fetch('http://destination.example/managed')).text(), 'destination fixture')
    await waitFor(() => network.snapshot().entries.some((entry) => entry.source === 'claude' && entry.state === 'completed'))
    const entries = network.snapshot().entries
    assert.equal(entries.length, 6)
    const actual = entries.find((entry) => entry.source === 'claude')!
    assert.equal(actual.host, 'destination.example')
    assert.equal(actual.proxyEndpoint, proxyUrl)
    assert.equal(actual.routeEvidence, 'connection')
    assert.ok(actual.bytesSent! > 0 && actual.bytesReceived! > 0)
    assert.equal(proxyHits, 4)
    assert.equal(directHits, 2)
    assert.ok(entries.filter((entry) => entry.routeEvidence === 'session').every((entry) => entry.bytesSent === null && entry.bytesReceived === null))
    assert.doesNotMatch(JSON.stringify(entries), /private|token|fixture-secret|managed\//)
    result.entries = entries
    result.proxyHits = proxyHits
    result.directHits = directHits
    result.noDuplicateManagedRecord = true
    result.browserRedirectAndReleasedExtensionLifecycle = true
    result.noSensitiveRequestFields = true
    result.passed = true
  } catch (error) {
    failure = error
    result.error = error instanceof Error ? error.stack : String(error)
  } finally {
    if (browser) removeBrowserSessionRequestGate(browser)
    await getManagedNetwork().close()
    for (const socket of sockets) socket.destroy()
    await Promise.all(servers.map((server) => new Promise<void>((resolve) => server.close(() => resolve()))))
    result.serversClosed = servers.every((server) => !server.listening)
    writeFileSync(join(evidence, 'network-runtime.json'), JSON.stringify(result, null, 2) + '\n')
    app.exit(failure ? 1 : 0)
  }
})()
