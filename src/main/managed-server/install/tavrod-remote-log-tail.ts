// Decorate logged errors with a bounded redacted host tail, never telemetry; missing host evidence preserves the original failure.
import { redactString } from '../../../shared/observability/redactor'
import { quotePosixShell } from '../../../shared/shell/launch/shell-argument-quoting'
import { TAVROD_LOG_FILENAME } from './tavrod-remote-host-support'
import { execCommand } from '../../ssh/remote-exec/remote-exec-command'
import {
  isWindowsRemoteHost,
  joinRemotePath,
  type RemoteHostPlatform
} from '../../ssh/remote-host/ssh-remote-platform'
import {
  tavrodWindowsSlotOpCommand,
  readTavrodWindowsEncodedAnswer
} from './tavrod-remote-windows-node'
import { TAVROD_WINDOWS_LOG_TAIL_MARKER } from '../host-state/tavrod-windows-host-script'
import type { TavrodRemoteExecTarget } from './tavrod-remote-runtime-control'

export const TAVROD_LOG_TAIL_LINES = 40
export const TAVROD_LOG_TAIL_MAX_BYTES = 8 * 1024
// Error decoration must not add an unbounded delay.
const TAVROD_LOG_TAIL_TIMEOUT_MS = 10_000

export function tavrodLogTailCommand(host: RemoteHostPlatform, slotDir: string): string {
  const log = joinRemotePath(host, slotDir, TAVROD_LOG_FILENAME)
  if (isWindowsRemoteHost(host)) {
    return tavrodWindowsSlotOpCommand(host, slotDir, 'log-tail', [
      log,
      String(TAVROD_LOG_TAIL_MAX_BYTES)
    ])
  }
  return `tail -c ${TAVROD_LOG_TAIL_MAX_BYTES} ${quotePosixShell(log)} 2>/dev/null || true`
}

export function parseTavrodLogTail(host: RemoteHostPlatform, output: string): string | null {
  const raw = isWindowsRemoteHost(host)
    ? (readTavrodWindowsEncodedAnswer(output, TAVROD_WINDOWS_LOG_TAIL_MARKER) ?? '')
    : output
  const bounded = Buffer.from(raw, 'utf8').subarray(-TAVROD_LOG_TAIL_MAX_BYTES).toString('utf8')
  const lines = bounded.replace(/\s+$/u, '').split(/\r?\n/u).slice(-TAVROD_LOG_TAIL_LINES)
  const tail = redactString(lines.join('\n'))
  return tail.trim() ? tail : null
}

async function readTavrodLogTail(
  target: TavrodRemoteExecTarget,
  slotDir: string
): Promise<string | null> {
  try {
    // Observe cancellation failures without reusing the already-aborted request signal.
    const output = await execCommand(target.conn, tavrodLogTailCommand(target.host, slotDir), {
      wrapCommand: target.host.commandDialect !== 'powershell',
      timeoutMs: TAVROD_LOG_TAIL_TIMEOUT_MS
    })
    return parseTavrodLogTail(target.host, output)
  } catch (error) {
    console.warn('[ssh] Could not read the tavrod.log tail:', error)
    return null
  }
}

export async function withTavrodLogTail(
  target: TavrodRemoteExecTarget,
  slotDir: string,
  message: string
): Promise<string> {
  const tail = await readTavrodLogTail(target, slotDir)
  return tail ? `${message}\nLast lines of tavrod.log:\n${tail}` : message
}
