import { runProcess } from '@tavro/process-host'
import { createHash } from 'node:crypto'
import { basename } from 'node:path'
import {
  NETWORK_NO_FIXED_REMOTE_HOST,
  type NetworkEntry,
  type NetworkSnapshot
} from '../../../shared/network/managed-network'
import { MAX_NETWORK_ENTRIES } from './network-monitor'

const SAMPLE_TIMEOUT = 5000
const MAX_SAMPLE_GAP = 10_000
type Command = (file: string, args: string[], signal: AbortSignal) => Promise<string>
type Observation = Omit<NetworkEntry, 'id' | 'startedAt'>

const command: Command = async (program, args, signal) => {
  const result = await runProcess({
    program,
    args,
    signal,
    timeoutMs: SAMPLE_TIMEOUT,
    maxOutputBytes: 4 * 1024 * 1024,
    killOnOutputLimit: true
  })
  if (signal.aborted) {
    throw new Error('System network sampling stopped.')
  }
  if (result.timedOut) {
    throw new Error(`${basename(program)} timed out while sampling system connections.`)
  }
  if (result.outputTruncated) {
    throw new Error('The system network sample exceeded its size limit.')
  }
  if (result.code === 0) {
    return result.stdout
  }
  if (result.stderr.includes('NStatManagerCreate')) {
    throw new Error('macOS denied access to network statistics.')
  }
  throw new Error(`${basename(program)} exited with status ${result.code ?? 'unknown'}.`)
}

function csvRow(line: string): string[] {
  const cells: string[] = []
  let cell = '',
    quoted = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        cell += '"'
        i++
      } else {
        quoted = !quoted
      }
    } else if (char === ',' && !quoted) {
      cells.push(cell)
      cell = ''
    } else {
      cell += char
    }
  }
  if (quoted) {
    throw new Error('System network statistics contain an unclosed CSV field.')
  }
  return [...cells, cell]
}

function endpoint(value: string, ipv6: boolean) {
  const split = value.lastIndexOf(ipv6 ? '.' : ':')
  if (split < 1) {
    throw new Error('Unrecognized system network address.')
  }
  const host = value.slice(0, split),
    port = value.slice(split + 1)
  if (port !== '*' && (!/^\d+$/.test(port) || Number(port) > 65535)) {
    throw new Error('Unrecognized system network port.')
  }
  return { host, port }
}

function bytes(value: string): number | null {
  if (value === '') {
    return null
  }
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw new Error('Unrecognized system network byte count.')
  }
  return Number(value)
}

export function processNames(output: string): Map<number, string> {
  const names = new Map<number, string>()
  for (const row of output.split(/\r?\n/)) {
    const match = row.match(/^\s*(\d+)\s+(.+)$/)
    if (!match) {
      continue
    }
    const executable = match[2]!
    // The outer application identifies Chromium/Electron helpers without exposing executable paths.
    const app = executable.match(/\/([^/]+)\.app\//)?.[1]
    names.set(Number(match[1]), app ?? basename(executable))
  }
  return names
}

/** Adapt macOS's installed nettop CSV; no DNS lookups, packet capture, or payload access. */
export function parseSystemConnections(output: string, names: Map<number, string>): Observation[] {
  const lines = output.trim().split(/\r?\n/),
    header = csvRow(lines.shift() ?? '')
  const fields = ['interface', 'state', 'bytes_in', 'bytes_out'] as const
  const columns = Object.fromEntries(fields.map((field) => [field, header.indexOf(field)]))
  if (fields.some((field) => columns[field]! < 0)) {
    throw new Error('macOS nettop omitted required network fields.')
  }
  const result: Observation[] = []
  let process: { pid: number; name: string } | undefined
  for (const line of lines) {
    if (!line.trim()) {
      continue
    }
    const row = csvRow(line),
      label = row[0]!
    const owner = label.match(/^(.+)\.(\d+)$/)
    if (owner && !label.includes('<->')) {
      const pid = Number(owner[2])
      process = { pid, name: names.get(pid) ?? owner[1]! }
      continue
    }
    const connection = label.match(/^(tcp|udp)([46]) (.+)<->(.+)$/)
    if (!connection || !process) {
      throw new Error('Unrecognized system network connection or process.')
    }
    if (fields.some((field) => row[columns[field]!] === undefined)) {
      throw new Error('Incomplete system network connection.')
    }
    const state = row[columns.state!]!
    if (state === 'Listen') {
      continue
    }
    const local = endpoint(connection[3]!, connection[2] === '6'),
      remote = endpoint(connection[4]!, connection[2] === '6')
    result.push({
      source: 'system',
      processName: process.name,
      pid: process.pid,
      host: remote.host,
      port: remote.port,
      localAddress: local.host,
      localPort: local.port,
      protocol: `${connection[1]!.toUpperCase()} / IPv${connection[2]}`,
      socketState: state,
      networkInterface: row[columns.interface!],
      state: 'open',
      route: null,
      bytesSent: bytes(row[columns.bytes_out!]!),
      bytesReceived: bytes(row[columns.bytes_in!]!)
    })
  }
  return result
}

type Options = { platform?: string; run?: Command; now?: () => number }
export class SystemNetworkMonitor {
  private pending?: Promise<NetworkSnapshot>
  private controller?: AbortController
  private entries = new Map<string, NetworkEntry>()
  private lastSample = 0
  private closed = false
  constructor(private readonly options: Options = {}) {}

  snapshot(): Promise<NetworkSnapshot> {
    if (this.closed) {
      return Promise.reject(new Error('System network sampling stopped.'))
    }
    if ((this.options.platform ?? process.platform) !== 'darwin') {
      return Promise.reject(new Error('System connection sampling is available on macOS.'))
    }
    this.pending ??= this.sample().finally(() => {
      this.pending = undefined
    })
    return this.pending
  }

  close() {
    this.closed = true
    this.controller?.abort()
    this.entries.clear()
  }

  private async sample(): Promise<NetworkSnapshot> {
    const run = this.options.run ?? command
    const controller = new AbortController()
    this.controller = controller
    let output: string, processes: string
    try {
      ;[output, processes] = await Promise.all([
        run(
          '/usr/bin/nettop',
          ['-L', '1', '-n', '-x', '-J', 'interface,state,bytes_in,bytes_out'],
          controller.signal
        ),
        run('/bin/ps', ['-axo', 'pid=,comm='], controller.signal)
      ])
    } catch (error) {
      controller.abort()
      throw error
    }
    if (this.closed) {
      throw new Error('System network sampling stopped.')
    }
    const observations = parseSystemConnections(output, processNames(processes))
    const now = (this.options.now ?? Date.now)()
    const previous =
      now - this.lastSample <= MAX_SAMPLE_GAP ? this.entries : new Map<string, NetworkEntry>()
    const next = new Map<string, NetworkEntry>()
    const occurrences = new Map<string, number>()
    for (const entry of observations) {
      const identity = JSON.stringify([
        entry.pid,
        entry.processName,
        entry.protocol,
        entry.localAddress,
        entry.localPort,
        entry.host,
        entry.port,
        entry.networkInterface
      ])
      const occurrence = occurrences.get(identity) ?? 0
      occurrences.set(identity, occurrence + 1)
      const id = `system-${createHash('sha256').update(`${identity}:${occurrence}`).digest('hex').slice(0, 24)}`
      const old = previous.get(id)
      const reset =
        old &&
        ((entry.bytesSent ?? 0) < (old.bytesSent ?? 0) ||
          (entry.bytesReceived ?? 0) < (old.bytesReceived ?? 0))
      next.set(id, { ...entry, id, startedAt: old && !reset ? old.startedAt : now })
    }
    // Keep active connections only. Absence between samples does not prove the exact close time.
    const entries = [...next.values()]
      .sort((a, b) => {
        const remotePeerOrder =
          Number(a.host === NETWORK_NO_FIXED_REMOTE_HOST) -
          Number(b.host === NETWORK_NO_FIXED_REMOTE_HOST)
        return (
          remotePeerOrder ||
          a.processName!.localeCompare(b.processName!) ||
          a.pid! - b.pid! ||
          a.id.localeCompare(b.id)
        )
      })
      .slice(0, MAX_NETWORK_ENTRIES)
    this.entries = new Map(entries.map((entry) => [entry.id, entry]))
    this.lastSample = now
    return { entries, scope: 'computer', totalEntries: next.size }
  }
}
