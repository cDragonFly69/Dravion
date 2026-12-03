// Wait on-host in one bounded exec; repeated SSH polling spawned process bursts and triggered Windows EDR.
import { quotePosixShell } from '../../../shared/shell/launch/shell-argument-quoting'
import {
  isWindowsRemoteHost,
  joinRemotePath,
  type RemoteHostPlatform
} from '../../ssh/remote-host/ssh-remote-platform'
import {
  TAVROD_PID_FILENAME,
  TAVROD_PID_MACHINE_FILENAME,
  TAVROD_READINESS_FILENAME,
  TAVROD_READINESS_MAX_BYTES,
  TAVROD_LAUNCH_MACHINE_COMMAND,
  POSIX_NO_SUCH_PROCESS_CASE
} from './tavrod-remote-host-support'
import {
  parseTavrodReadinessOutput,
  readTavrodReadinessCommand,
  type TavrodReadinessParse
} from './tavrod-remote-launch'
import {
  tavrodWindowsSlotOpCommand,
  readTavrodWindowsEncodedAnswer
} from './tavrod-remote-windows-node'
import { TAVROD_WINDOWS_READINESS_MARKER } from '../host-state/tavrod-windows-host-script'

// Stay below the 30-second exec timeout so waits can answer before channel expiry.
export const TAVROD_READINESS_WAIT_MAX_SECONDS = 20

const TAVROD_LAUNCH_EXITED_MARKER = 'TAVROD_LAUNCH_EXITED'

function posixReadinessWaitCommand(
  host: RemoteHostPlatform,
  remoteInstallDir: string,
  waitSeconds: number
): string {
  const file = quotePosixShell(joinRemotePath(host, remoteInstallDir, TAVROD_READINESS_FILENAME))
  const read = `head -c ${TAVROD_READINESS_MAX_BYTES + 1} ${file} 2>/dev/null`
  const pidFile = quotePosixShell(joinRemotePath(host, remoteInstallDir, TAVROD_PID_FILENAME))
  const pidMachine = quotePosixShell(
    joinRemotePath(host, remoteInstallDir, TAVROD_PID_MACHINE_FILENAME)
  )
  return [
    // Fail early only on proven exit from the launching machine; shared homes and unverified PIDs must keep waiting.
    `tavrod_launch_here() { tavrod_recorded=$(cat ${pidMachine} 2>/dev/null) && [ -n "$tavrod_recorded" ] && [ "$tavrod_recorded" = "$(${TAVROD_LAUNCH_MACHINE_COMMAND} 2>/dev/null)" ]; };`,
    `tavrod_launch_exited() { tavrod_launch_here || return 1; pid=$(cat ${pidFile} 2>/dev/null); case "$pid" in "" | *[!0-9]*) return 1;; esac;`,
    `probe_error=$(LC_ALL=C kill -0 "$pid" 2>&1) || { case "$probe_error" in ${POSIX_NO_SUCH_PROCESS_CASE}) return 0;; esac; return 1; };`,
    'case "$(ps -o stat= -p "$pid" 2>/dev/null)" in Z*) return 0;; esac; return 1; };',
    // Probe fractional sleep once; POSIX hosts may support only integer seconds.
    'if sleep 0.05 2>/dev/null; then tavrod_readiness_wait_step=0.05; tavrod_readiness_full_every=5;',
    'else tavrod_readiness_wait_step=1; tavrod_readiness_full_every=1; fi;',
    // Bound elapsed time, not iterations: slow filesystem reads otherwise overrun the client exec deadline.
    `tavrod_readiness_wait_end=$(($(date +%s) + ${waitSeconds})); tavrod_readiness_polls=0;`,
    // Between full checks (every 0.25 s) only a builtin test watches for the file, so polling spawns nothing.
    `while :; do if [ -s ${file} ] || [ $((tavrod_readiness_polls % tavrod_readiness_full_every)) -eq 0 ]; then`,
    '[ "$(date +%s)" -lt "$tavrod_readiness_wait_end" ] || break;',
    `[ "$(${read} | wc -l)" -gt 0 ] && break;`,
    `[ "$(${read} | wc -c)" -gt ${TAVROD_READINESS_MAX_BYTES} ] && break;`,
    `tavrod_launch_exited && { echo ${TAVROD_LAUNCH_EXITED_MARKER}; break; };`,
    'fi; tavrod_readiness_polls=$((tavrod_readiness_polls + 1)); sleep "$tavrod_readiness_wait_step"; done;',
    `${read} || true`
  ].join(' ')
}

export function tavrodReadinessWaitCommand(
  host: RemoteHostPlatform,
  remoteInstallDir: string,
  waitSeconds: number
): string {
  const seconds = Math.max(0, Math.min(TAVROD_READINESS_WAIT_MAX_SECONDS, Math.ceil(waitSeconds)))
  if (!isWindowsRemoteHost(host)) {
    return posixReadinessWaitCommand(host, remoteInstallDir, seconds)
  }
  return tavrodWindowsSlotOpCommand(host, remoteInstallDir, 'readiness-wait', [
    joinRemotePath(host, remoteInstallDir, TAVROD_READINESS_FILENAME),
    String(TAVROD_READINESS_MAX_BYTES),
    String(seconds)
  ])
}

export function parseTavrodReadinessWaitOutput(
  host: RemoteHostPlatform,
  output: string
): TavrodReadinessParse {
  return parseTavrodReadinessOutput(
    isWindowsRemoteHost(host)
      ? (readTavrodWindowsEncodedAnswer(output, TAVROD_WINDOWS_READINESS_MARKER) ?? '')
      : withoutLaunchExitedMarker(output)
  )
}

export function tavrodLaunchExitedDuringWait(host: RemoteHostPlatform, output: string): boolean {
  return !isWindowsRemoteHost(host) && output.startsWith(`${TAVROD_LAUNCH_EXITED_MARKER}\n`)
}

function withoutLaunchExitedMarker(output: string): string {
  return output.startsWith(`${TAVROD_LAUNCH_EXITED_MARKER}\n`)
    ? output.slice(TAVROD_LAUNCH_EXITED_MARKER.length + 1)
    : output
}

export function readTavrodReadinessNowCommand(
  host: RemoteHostPlatform,
  remoteInstallDir: string
): string {
  // Windows host wait with zero delay substitutes for the unavailable head command.
  return isWindowsRemoteHost(host)
    ? tavrodReadinessWaitCommand(host, remoteInstallDir, 0)
    : readTavrodReadinessCommand(host, remoteInstallDir)
}
