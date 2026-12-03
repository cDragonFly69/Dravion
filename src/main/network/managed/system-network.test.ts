import { expect, test } from 'vitest'
import { MAX_NETWORK_ENTRIES } from './network-monitor'
import { SystemNetworkMonitor } from './system-network'

test('system sampling keeps addressed connections ahead of sockets without a remote peer', async () => {
  const rows = [',interface,state,bytes_in,bytes_out', 'airportd.42']
  for (let index = 0; index < MAX_NETWORK_ENTRIES; index += 1) {
    rows.push(`udp4 10.0.0.2:${5000 + index}<->*:*,en0,Active,0,0`)
  }
  rows.push('api-client.99', 'tcp4 10.0.0.2:61000<->203.0.113.9:443,en0,Established,12,34')

  const nettop = rows.join('\n')
  const monitor = new SystemNetworkMonitor({
    platform: 'darwin',
    now: () => 1000,
    run: async (program) => (program === '/usr/bin/nettop' ? nettop : '42 airportd\n99 api-client')
  })

  const snapshot = await monitor.snapshot()
  monitor.close()

  expect(snapshot.totalEntries).toBe(MAX_NETWORK_ENTRIES + 1)
  expect(snapshot.entries).toHaveLength(MAX_NETWORK_ENTRIES)
  expect(snapshot.entries[0]).toMatchObject({
    host: '203.0.113.9',
    port: '443',
    processName: 'api-client'
  })
  expect(snapshot.entries.some((entry) => entry.host === '*')).toBe(true)
})
