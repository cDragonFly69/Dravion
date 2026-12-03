// Win32-OpenSSH kills session jobs; require native breakaway without WMI/PowerShell, then record PID plus creation time.
import {
  TAVROD_WINDOWS_BREAKAWAY_CONTRACT,
  parseWindowsBreakawayLaunchReport,
  WINDOWS_BREAKAWAY_ENV_FLAG,
  WINDOWS_BREAKAWAY_LAUNCH_FLAG,
  WINDOWS_BREAKAWAY_PROCESS_FILE_FLAG,
  WINDOWS_BREAKAWAY_STDERR_FLAG,
  WINDOWS_BREAKAWAY_STDERR_KEEP_PREVIOUS_FLAG,
  WINDOWS_BREAKAWAY_STDOUT_FLAG
} from '../../../shared/remote-runtime/tavrod-lifecycle/windows-breakaway-launch'
import { joinRemotePath, type RemoteHostPlatform } from '../../ssh/remote-host/ssh-remote-platform'
import {
  tavrodWindowsNodeCommandLine,
  tavrodWindowsSlotOpCommand,
  readTavrodWindowsEncodedAnswer
} from './tavrod-remote-windows-node'
import {
  TAVROD_WINDOWS_ENTRY_MARKER,
  TAVROD_WINDOWS_RUNTIME_MARKER
} from '../host-state/tavrod-windows-host-script'
import {
  TAVROD_LOG_FILENAME,
  TAVROD_READINESS_FILENAME,
  TAVROD_WINDOWS_PROCESS_FILENAME
} from './tavrod-remote-host-support'
import { tavrodManagedLaunchEnv, type TavrodLaunchSpec } from './tavrod-remote-launch'
import { TAVROD_WINDOWS_LAUNCH_REFUSED_CODE } from '../../tavrod/diagnostics/tavrod-host-unavailable'

export class TavrodWindowsLaunchRefusedError extends Error {
  readonly code = TAVROD_WINDOWS_LAUNCH_REFUSED_CODE
  constructor(reason: string) {
    super(
      `The Windows host refused to start tavrod outside the SSH session (${reason}). tavrod needs ` +
        'a job that allows breakaway and a slot with the process-tree launcher; it never falls ' +
        'back to WMI.'
    )
    this.name = 'TavrodWindowsLaunchRefusedError'
  }
}

/** The launcher reported that it could not start tavrod. */
export class TavrodWindowsLaunchFailedError extends Error {
  constructor(detail: string) {
    super(`tavrod's Windows launcher did not start the candidate: ${detail}.`)
    this.name = 'TavrodWindowsLaunchFailedError'
  }
}

/** Resolve pinned slot runtime and remove stale instance-stop intent before launch. */
export function windowsTavrodLaunchRuntimeCommand(
  host: RemoteHostPlatform,
  slotDir: string
): string {
  return tavrodWindowsSlotOpCommand(host, slotDir, 'slot-runtime', [slotDir, 'clear-stop-request'])
}

export function readWindowsTavrodSlotRuntime(output: string): string {
  const runtime = readTavrodWindowsEncodedAnswer(output, TAVROD_WINDOWS_RUNTIME_MARKER)
  if (!runtime) {
    throw new Error('The Windows host did not name the runtime this tavrod slot needs.')
  }
  return runtime
}

/** Older host scripts omit entry, implying the legacy single-file launcher. */
export function readWindowsTavrodSlotEntry(
  output: string,
  host: RemoteHostPlatform,
  slotDir: string
): string {
  return (
    readTavrodWindowsEncodedAnswer(output, TAVROD_WINDOWS_ENTRY_MARKER) ??
    joinRemotePath(host, slotDir, 'tavrod.js')
  )
}

export function windowsTavrodLaunchCommand(
  host: RemoteHostPlatform,
  spec: TavrodLaunchSpec,
  slotRuntime: string,
  slotEntry = joinRemotePath(host, spec.remoteInstallDir, 'tavrod.js')
): string {
  const dir = spec.remoteInstallDir
  return tavrodWindowsNodeCommandLine(slotRuntime, [
    slotEntry,
    WINDOWS_BREAKAWAY_LAUNCH_FLAG,
    // CREATE_ALWAYS removes stale readiness before the launcher returns.
    WINDOWS_BREAKAWAY_STDOUT_FLAG,
    joinRemotePath(host, dir, TAVROD_READINESS_FILENAME),
    WINDOWS_BREAKAWAY_STDERR_FLAG,
    joinRemotePath(host, dir, TAVROD_LOG_FILENAME),
    // Preserve previous stderr for crash diagnosis across restart.
    WINDOWS_BREAKAWAY_STDERR_KEEP_PREVIOUS_FLAG,
    WINDOWS_BREAKAWAY_PROCESS_FILE_FLAG,
    joinRemotePath(host, dir, TAVROD_WINDOWS_PROCESS_FILENAME),
    WINDOWS_BREAKAWAY_ENV_FLAG,
    `TAVRO_VERSION=${spec.fullVersion}`,
    WINDOWS_BREAKAWAY_ENV_FLAG,
    `TAVRO_USER_DATA=${spec.userDataDir}`,
    ...tavrodManagedLaunchEnv(spec).flatMap(([name, value]) => [
      WINDOWS_BREAKAWAY_ENV_FLAG,
      `${name}=${value}`
    ]),
    TAVROD_WINDOWS_BREAKAWAY_CONTRACT.argsFlag,
    '--json',
    '--bind',
    spec.bindHost,
    '--port',
    String(spec.port)
  ])
}

export function hasWindowsTavrodLaunchReport(output: string): boolean {
  return parseWindowsBreakawayLaunchReport(TAVROD_WINDOWS_BREAKAWAY_CONTRACT, output) !== null
}

/** Return launched PID or surface native-breakaway refusal/failure. */
export function readWindowsTavrodLaunchReport(output: string): number {
  const report = parseWindowsBreakawayLaunchReport(TAVROD_WINDOWS_BREAKAWAY_CONTRACT, output)
  if (report?.method === 'breakaway') {
    return report.pid
  }
  if (report?.method === 'unavailable') {
    throw new TavrodWindowsLaunchRefusedError(
      report.step ? `${report.reason} at ${report.step}` : report.reason
    )
  }
  if (report?.method === 'failed') {
    throw new TavrodWindowsLaunchFailedError(
      `${report.reason}${report.step ? ` at ${report.step}` : ''} (code ${String(report.code ?? 0)})`
    )
  }
  throw new Error("tavrod's Windows launcher did not start the candidate: no launch report.")
}
