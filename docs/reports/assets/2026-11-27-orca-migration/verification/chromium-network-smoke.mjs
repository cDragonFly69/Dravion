import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createSocket } from 'node:dgram'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const orca = resolve(import.meta.dirname, '../../../../..')
const require = createRequire(join(orca, 'package.json'))
const directory = await mkdtemp(join(tmpdir(), 'orca-chromium-network-'))
const proxy = createServer()
const unavailable = createServer()
const stun = createSocket('udp4')
const sockets = new Set()
const targets = []
let udpPackets = 0
let child
stun.on('message', () => udpPackets++)
proxy.on('connection', socket => { sockets.add(socket); socket.on('close', () => sockets.delete(socket)) })
proxy.on('connect', (request, socket) => {
  targets.push(request.url)
  socket.write('HTTP/1.1 200 Connection Established\r\n\r\n')
  socket.once('data', () => {
    const body = '<!doctype html><link rel="dns-prefetch" href="//prefetch-smoke.invalid"><body data-fixture="proxy">Controlled proxy response</body>'
    socket.end(`HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: ${Buffer.byteLength(body)}\r\nConnection: close\r\n\r\n${body}`)
  })
})
try {
  await new Promise(resolve => proxy.listen(0, '127.0.0.1', resolve))
  await new Promise(resolve => unavailable.listen(0, '127.0.0.1', resolve))
  const failedProxy = `http://127.0.0.1:${unavailable.address().port}`
  await new Promise(resolve => unavailable.close(resolve))
  await new Promise(resolve => stun.bind(0, '127.0.0.1', resolve))
  await writeFile(join(directory, 'managed-network-settings.json'), JSON.stringify({ revision: 1,
    settings: { strictProxy: true, proxyUrl: `http://127.0.0.1:${proxy.address().port}`,
      blockedHosts: [], claudeProxy: { mode: 'proxy', url: `http://127.0.0.1:${proxy.address().port}` } } }))
  const entry = join(directory, 'smoke.cjs')
  await require('esbuild').build({ entryPoints: [join(import.meta.dirname, 'chromium-network-smoke.ts')],
    bundle: true, platform: 'node', format: 'cjs', external: ['electron'], outfile: entry, logLevel: 'warning' })
  const env = { ...process.env, ORCA_BACKGROUND_LAUNCH: '1', ORCA_NETWORK_SMOKE_PROFILE: directory,
    ORCA_NETWORK_SMOKE_STUN_PORT: String(stun.address().port), ORCA_NETWORK_SMOKE_FAILED_PROXY: failedProxy }
  delete env.ELECTRON_RUN_AS_NODE
  child = spawn(require('electron'), [entry], { env, stdio: ['ignore', 'pipe', 'pipe'] })
  let logs = ''
  child.stdout.on('data', chunk => { logs += chunk })
  child.stderr.on('data', chunk => { logs += chunk })
  const code = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { child.kill('SIGKILL'); reject(new Error('Chromium smoke exceeded 45 seconds\n' + logs)) }, 45_000)
    child.once('error', error => { clearTimeout(timer); reject(error) })
    child.once('close', code => { clearTimeout(timer); resolve(code) })
  })
  assert.equal(code, 0, logs)
  assert.equal(udpPackets, 0)
  assert.ok(targets.includes('browser-smoke.invalid:80'))
  const result = { ...JSON.parse(await readFile(join(directory, 'result.json'), 'utf8')), stunUdpPackets: udpPackets,
    proxyTargets: targets, processExited: true }
  await writeFile(join(import.meta.dirname, 'chromium-network-result.json'), JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify(result, null, 2))
} finally {
  if (child && child.exitCode === null) child.kill('SIGKILL')
  for (const socket of sockets) socket.destroy()
  proxy.closeAllConnections()
  if (proxy.listening) await new Promise(resolve => proxy.close(resolve))
  if (unavailable.listening) await new Promise(resolve => unavailable.close(resolve))
  stun.close()
  await rm(directory, { recursive: true, force: true })
}
