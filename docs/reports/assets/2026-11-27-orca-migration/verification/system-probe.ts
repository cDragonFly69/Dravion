import assert from 'node:assert/strict'
import { parseSystemConnections, processNames, SystemNetworkMonitor } from '../../../../../src/main/network/managed/system-network'
const header = ',interface,state,bytes_in,bytes_out,\n'
const fixture = header + 'Synthetic App Helper.45,,,20,10,\n' +
  'tcp4 127.0.0.1:5000<->127.0.0.1:8080,lo0,Established,20,10,\n' +
  'tcp6 fe80::1%en0.5001<->2001:db8::1.443,en0,SynSent,0,0,\n' +
  'tcp4 *:1234<->*:*,lo0,Listen,,,\n' +
  'udp6 *.5353<->*.*,en0,,,0,\n'
const processes = ' 45 /Applications/Synthetic App.app/Contents/MacOS/Synthetic App'
const rows = parseSystemConnections(fixture, processNames(processes))
assert.equal(rows.length, 3)
assert.equal(rows[0]?.processName, 'Synthetic App')
assert.equal(rows[0]?.route, null)
assert.equal(rows[1]?.localAddress, 'fe80::1%en0')
assert.equal(rows[2]?.bytesReceived, null)
assert.throws(() => parseSystemConnections(header + 'broken\n', new Map()))
let now = 1000
const system = new SystemNetworkMonitor({platform:'darwin', now:()=>now, run:async (path)=>path.endsWith('ps')?processes:fixture})
assert.equal((await system.snapshot()).entries[0]?.startedAt, 1000)
now = 3000
assert.equal((await system.snapshot()).entries[0]?.startedAt, 1000)
now = 14_000
assert.equal((await system.snapshot()).entries[0]?.startedAt, 14_000)
system.close()
await assert.rejects(new SystemNetworkMonitor({ platform: 'win32' }).snapshot(), /available on macOS/)
const real = new SystemNetworkMonitor()
const live = await real.snapshot().then(({ totalEntries })=>({ok:true,totalEntries}), (error:unknown)=>({ok:false,error:String(error)}))
real.close()
console.log(JSON.stringify({fixtureParser:true, firstObservation:true, windowsUnsupported:true, live}, null, 2))
