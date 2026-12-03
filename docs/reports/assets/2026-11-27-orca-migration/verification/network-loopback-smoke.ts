import assert from 'node:assert/strict'
import dns from 'node:dns'
import { EventEmitter } from 'node:events'
import { createServer, request, type Server } from 'node:http'
import { isIP, type AddressInfo } from 'node:net'
import type { Duplex } from 'node:stream'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { NetworkService } from '../../../../../src/main/network/managed/network-service'
import { configureManagedNetworkDesktop, getManagedNetwork } from '../../../../../src/main/network/managed/network-desktop'
import { managedExecutorEnvironment, managedExecutorLaunch } from '../../../../../src/main/network/managed/managed-executor-launch'
import { resolveProviderChildEnv } from '../../../../../src/main/provider-process/provider-process-launch'

const sockets = new Set<Duplex>()
const servers: Server[] = []
const originalLookup = dns.lookup
let dnsLookups = 0
dns.lookup = ((...args: unknown[]) => {
  if (isIP(String(args[0]))) return Reflect.apply(originalLookup, dns, args)
  dnsLookups++
  throw new Error(`Unexpected DNS lookup for ${String(args[0])}`)
}) as typeof dns.lookup

function track(server: Server): Server {
  servers.push(server)
  server.on('connection', (socket) => {
    sockets.add(socket)
    socket.once('end', () => socket.destroy())
    socket.once('close', () => sockets.delete(socket))
  })
  return server
}

function fixture(label: string) {
  const targets: string[] = []
  const server = track(createServer())
  server.on('connect', (req, socket) => {
    const target = req.url ?? ''
    targets.push(target)
    socket.write('HTTP/1.1 200 Connection Established\r\n\r\n')
    if (target.startsWith('tunnel.')) {
      socket.on('data', (data) => socket.write(data))
      return
    }
    socket.once('data', (data) => {
      if (target.startsWith('websocket.')) {
        assert.match(data.toString(), /^GET \/socket\?private-query=fixture HTTP\/1.1/)
        socket.write('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n')
        socket.on('data', (frame) => socket.write(frame))
      } else {
        const body = JSON.stringify({ fixture: label })
        socket.end(`HTTP/1.1 200 OK\r\nContent-Length: ${Buffer.byteLength(body)}\r\nConnection: close\r\n\r\n${body}`)
      }
    })
  })
  return { server, targets }
}

async function listen(server: Server): Promise<string> {
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

async function httpVia(endpoint: string, target: string) {
  return new Promise<{ status: number; body: string }>((resolve, reject) => {
    const url = new URL(endpoint)
    const outgoing = request({ hostname: url.hostname, port: url.port, path: target, agent: false, headers: { authorization: 'Bearer fixture-secret' } }, (response) => {
      const body: Buffer[] = []
      response.on('data', (data) => body.push(data))
      response.once('error', reject)
      response.once('end', () => resolve({ status: response.statusCode ?? 0, body: Buffer.concat(body).toString() }))
    })
    outgoing.once('error', reject)
    outgoing.end()
  })
}

async function streamVia(endpoint: string, websocket: boolean): Promise<Duplex> {
  return new Promise<Duplex>((resolve, reject) => {
    const url = new URL(endpoint)
    const outgoing = request({
      hostname: url.hostname, port: url.port, agent: false,
      method: websocket ? 'GET' : 'CONNECT',
      path: websocket ? 'ws://websocket.fixture.invalid/socket?private-query=fixture' : 'tunnel.fixture.invalid:443',
      ...(websocket ? { headers: { connection: 'Upgrade', upgrade: 'websocket' } } : {})
    })
    outgoing.once(websocket ? 'upgrade' : 'connect', (response, socket, head) => {
      assert.equal(response.statusCode, websocket ? 101 : 200)
      assert.equal(head.length, 0)
      sockets.add(socket)
      socket.once('close', () => sockets.delete(socket))
      resolve(socket)
    })
    outgoing.once('error', reject)
    outgoing.end()
  })
}

async function echo(stream: Duplex): Promise<void> {
  const data = new Promise<Buffer>((resolve, reject) => { stream.once('data', resolve); stream.once('error', reject) })
  stream.write('fixture-payload')
  assert.equal((await data).toString(), 'fixture-payload')
}

const resultPath = join(process.env.ORCA_VERIFY_OUTPUT_DIR ?? import.meta.dirname, 'network-loopback-result.json')
const directory = await mkdtemp(join(tmpdir(), 'orca-loopback-smoke-'))
let network: NetworkService | undefined
try {
  const primary = fixture('primary')
  const claude = fixture('claude')
  const proxyUrl = await listen(primary.server)
  const claudeUrl = await listen(claude.server)
  console.log('stage: fixtures listening')
  let localRequests = 0
  const localUrl = await listen(track(createServer((_request, response) => { localRequests++; response.end('local') })))
  const earlier = new NetworkService(join(directory, 'managed-network-settings.json'))
  await earlier.saveSettings({ revision: 0, settings: { strictProxy: true, proxyUrl, blockedHosts: ['blocked.fixture.invalid', '192.0.2.1', '2001:db8::1'], claudeProxy: { mode: 'proxy', url: claudeUrl } } })
  assert.equal(earlier.protectionActive, false)
  await earlier.close()
  const app = new EventEmitter() as EventEmitter & { commandLine: { appendSwitch: (name: string, value?: string) => void } }
  const switches: Record<string, string | true> = {}
  app.commandLine = { appendSwitch: (name, value) => { switches[name] = value ?? true } }
  configureManagedNetworkDesktop(app as never, directory)
  network = getManagedNetwork()
  await network.start()
  console.log('stage: managed proxy started')
  assert.equal(network.protectionActive, true)
  assert.equal(new Set(['app', 'browser', 'claude', 'executor'].map((source) => network!.endpoint(source as 'app'))).size, 4)
  for (const source of ['app', 'browser', 'executor'] as const) {
    const response = await httpVia(network.endpoint(source), `http://${source}.fixture.invalid/?private-query=fixture`)
    assert.equal(response.status, 200)
    assert.equal(JSON.parse(response.body).fixture, 'primary')
    console.log(`stage: HTTP ${source}`)
  }
  assert.equal(JSON.parse((await httpVia(network.endpoint('claude'), 'http://claude.fixture.invalid/')).body).fixture, 'claude')
  const env = managedExecutorEnvironment({ hTTps_PrOxY: 'http://old.invalid', no_proxy: '*' })
  assert.equal(env.HTTPS_PROXY, network.endpoint('executor'))
  assert.equal(env.no_proxy, 'localhost,127.0.0.1,::1')
  assert.equal(env.hTTps_PrOxY, undefined)
  const launch = managedExecutorLaunch({ command: 'fixture', args: [], env: { HTTPS_PROXY: 'http://old.invalid', NO_PROXY: '*' }, envToDelete: ['HTTPS_PROXY'] })
  assert.equal(resolveProviderChildEnv(launch, process.env).HTTPS_PROXY, network.endpoint('executor'))
  const tunnel = await streamVia(network.endpoint('executor'), false)
  await echo(tunnel)
  console.log('stage: CONNECT echo')
  const websocket = await streamVia(network.endpoint('browser'), true)
  await echo(websocket)
  console.log('stage: WebSocket echo')
  websocket.destroy()
  for (const host of ['blocked.fixture.invalid', 'sub.blocked.fixture.invalid', '[2001:0db8:0000:0000:0000:0000:0000:0001]', '[::ffff:192.0.2.1]']) {
    assert.equal((await httpVia(network.endpoint('app'), `http://${host}/`)).status, 403)
  }
  assert.equal((await httpVia(network.endpoint('app'), localUrl)).body, 'local')
  assert.equal(localRequests, 1)
  console.log('stage: blocks and local exception')
  const tunnelClosed = new Promise<void>((resolve) => tunnel.once('close', resolve))
  const current = network.settingsSnapshot()
  await network.saveSettings({ revision: current.revision, settings: { ...current.settings, proxyUrl: claudeUrl } })
  await tunnelClosed
  console.log('stage: live tunnel retired')
  assert.equal(JSON.parse((await httpVia(network.endpoint('app'), 'http://changed.fixture.invalid/')).body).fixture, 'claude')
  await new Promise<void>((resolve, reject) => primary.server.close((error) => error ? reject(error) : resolve()))
  console.log('stage: old upstream closed')
  await network.saveSettings({ revision: network.settingsSnapshot().revision, settings: current.settings })
  assert.equal((await httpVia(network.endpoint('app'), 'http://unavailable.fixture.invalid/')).status, 502)
  assert.equal(dnsLookups, 0)
  assert.equal(localRequests, 1)
  const snapshot = network.snapshot()
  assert.equal(snapshot.entries.filter((entry) => entry.state === 'blocked').length, 4)
  assert.ok(snapshot.entries.some((entry) => entry.host === 'unavailable.fixture.invalid' && entry.state === 'failed'))
  assert.ok(snapshot.entries.some((entry) => entry.bytesSent! > 0 && entry.bytesReceived! > 0))
  assert.doesNotMatch(JSON.stringify(snapshot), /private-query|fixture-secret|fixture-payload|authorization/)
  await writeFile(resultPath, JSON.stringify({ passed: true, runtime: process.version, fixtures: 'loopback only; no external services', protocols: ['HTTP', 'CONNECT', 'WebSocket upgrade'], isolatedRoutes: 4, claudeSeparateUpstream: true, executorEnvironmentSealed: true, equivalentIPBlocks: true, routeChangeClosesActiveTunnel: true, failureReturns502WithoutDnsOrDirectRetry: true, dnsLookups, localRequests, snapshotMetadataOnly: true, entryCount: snapshot.entries.length, chromiumStartupSwitchesConfigured: switches, actualChromiumValidation: false }, null, 2))
  console.log('Network loopback smoke passed')
} catch (error) {
  await writeFile(resultPath, JSON.stringify({ passed: false, error: String(error), dnsLookups }, null, 2))
  throw error
} finally {
  dns.lookup = originalLookup
  await network?.close()
  for (const socket of sockets) socket.destroy()
  await Promise.all(servers.map((server) => new Promise<void>((resolve) => server.close(() => resolve()))))
  await rm(directory, { recursive: true, force: true })
}
