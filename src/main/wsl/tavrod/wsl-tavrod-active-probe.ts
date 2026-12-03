/**
 * WSL reads an active slot's liveness, readiness and pid in one guest command; SSH keeps
 * `probeActiveTavrodReadiness`'s separate reads. The answers are judged exactly as those are.
 */
import type { TavrodHostTarget } from '../../managed-server/install/tavrod-host-transport'
import type { TavrodRemoteContext } from '../../managed-server/install/tavrod-remote-context'
import { tavrodLivenessProbeCommand } from '../../managed-server/install/tavrod-remote-launch'
import { readTavrodReadinessNowCommand } from '../../managed-server/install/tavrod-remote-readiness-wait'
import { execTavrodRemote } from '../../managed-server/install/tavrod-remote-runtime-control'
import { TAVROD_PID_FILENAME } from '../../managed-server/install/tavrod-remote-host-support'
import { managedTavrodInstallDir } from '../../managed-server/lifecycle/tavrod-managed-runtime-context'
import {
  activeTavrodReadinessFromOutput,
  assertActiveTavrodLive,
  TavrodActiveReadinessError
} from '../../managed-server/activation/tavrod-active-readiness'
import { computeLocalTavrodBuildHash } from '../../managed-server/install/tavrod-local-build-hash'
import type { ServeReadiness } from '../../server/serve-readiness'
import { quotePosixShell } from '../../../shared/shell/launch/shell-argument-quoting'
import { TAVROD_WSL_HOST_ENV } from '../../../shared/remote-runtime/serve-supervisor/tavrod-server-launch-env'
import { execCommand } from '../../ssh/remote-exec/remote-exec-command'
import { joinRemotePath } from '../../ssh/remote-host/ssh-remote-platform'

const SECTION_END = '__TAVRO_WSL_ACTIVE_PROBE_END__'
const WSL_HOST_LAUNCH = '__TAVRO_WSL_HOST_LAUNCH__'
const OTHER_LAUNCH = '__TAVRO_OTHER_LAUNCH__'

/**
 * How the serving tavrod was started: by a WSL host (it carries the marker), some other way
 * (usually an SSH host pointed at the distro, #43632), or unknown when its environment is unreadable.
 */
export type WslTavrodLaunchMode = 'wsl-host' | 'other' | 'unknown'

type WslContext = TavrodRemoteContext<TavrodHostTarget>

function pidFile(context: WslContext, fullVersion: string): string {
  return quotePosixShell(
    joinRemotePath(context.host, managedTavrodInstallDir(context, fullVersion), TAVROD_PID_FILENAME)
  )
}

function pidCommand(context: WslContext, fullVersion: string): string {
  return `cat ${pidFile(context, fullVersion)} 2>/dev/null || true`
}

/**
 * The readiness file says nothing of the launch, so read the process's own environment. An
 * unreadable or empty one (another user's process, a kernel thread) prints nothing: unknown.
 */
function launchModeCommand(context: WslContext, fullVersion: string): string {
  return (
    `tavrod_lp=$(cat ${pidFile(context, fullVersion)} 2>/dev/null); case "$tavrod_lp" in "" | *[!0-9]*) ;; ` +
    `*) tavrod_le=$(tr '\\0' '\\n' 2>/dev/null < "/proc/$tavrod_lp/environ"); ` +
    `if [ -n "$tavrod_le" ]; then if printf '%s\\n' "$tavrod_le" | ` +
    `grep -qx ${quotePosixShell(`${TAVROD_WSL_HOST_ENV}=1`)}; then echo ${WSL_HOST_LAUNCH}; ` +
    `else echo ${OTHER_LAUNCH}; fi; fi;; esac`
  )
}

function parseLaunchMode(output: string): WslTavrodLaunchMode {
  // A pid file without its newline runs the pid and the answer together.
  return output.includes(WSL_HOST_LAUNCH)
    ? 'wsl-host'
    : output.includes(OTHER_LAUNCH)
      ? 'other'
      : 'unknown'
}

function parsePid(output: string): number | null {
  const pid = Number.parseInt(output, 10)
  return Number.isSafeInteger(pid) && pid > 0 ? pid : null
}

export async function readWslTavrodPid(
  context: WslContext,
  fullVersion: string,
  signal?: AbortSignal
): Promise<number | null> {
  return parsePid(
    await execCommand(context.connection, pidCommand(context, fullVersion), { signal })
  )
}

/** Each section ends with a marker on its own line; the newline before it is the probe's own. */
export function wslTavrodActiveProbeCommand(context: WslContext, fullVersion: string): string {
  const installDir = managedTavrodInstallDir(context, fullVersion)
  const end = `printf '\\n%s\\n' ${SECTION_END}`
  return [
    tavrodLivenessProbeCommand(context.host, installDir),
    end,
    readTavrodReadinessNowCommand(context.host, installDir),
    end,
    pidCommand(context, fullVersion),
    // Same section as the pid: parsePid reads only its first number.
    launchModeCommand(context, fullVersion)
  ].join('\n')
}

export async function probeWslActiveTavrod(
  context: WslContext,
  localTavrodDir: string,
  fullVersion: string,
  signal?: AbortSignal
): Promise<{ readiness: ServeReadiness; pid: number | null; launch: WslTavrodLaunchMode }> {
  const output = await execTavrodRemote(
    { conn: context.connection, host: context.host, signal },
    wslTavrodActiveProbeCommand(context, fullVersion)
  )
  const sections = output.split(`\n${SECTION_END}\n`)
  if (sections.length !== 3) {
    throw new TavrodActiveReadinessError(
      'unverifiable',
      `tavrod ${fullVersion} process state is unverifiable.`
    )
  }
  const [liveness = '', readiness = '', pid = ''] = sections
  const expectation = { buildHash: computeLocalTavrodBuildHash(localTavrodDir), fullVersion }
  assertActiveTavrodLive(liveness, expectation)
  return {
    readiness: activeTavrodReadinessFromOutput(context.host, readiness, expectation),
    pid: parsePid(pid),
    launch: parseLaunchMode(pid)
  }
}
