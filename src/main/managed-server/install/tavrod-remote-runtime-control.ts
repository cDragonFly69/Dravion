import { TAVROD_STARTUP_READINESS_TIMEOUT_MS } from '../../../shared/remote-runtime/tavrod-distribution/tavrod-profile-preflight'
import {
  tavrodLaunchCommand,
  parseTavrodReadinessOutput,
  type TavrodLaunchSpec,
  type TavrodReadinessParse
} from './tavrod-remote-launch'
import {
  hasWindowsTavrodLaunchReport,
  readWindowsTavrodLaunchReport,
  readWindowsTavrodSlotRuntime,
  readWindowsTavrodSlotEntry,
  windowsTavrodLaunchCommand,
  windowsTavrodLaunchRuntimeCommand
} from './tavrod-remote-launch-windows'
import {
  TAVROD_READINESS_WAIT_MAX_SECONDS,
  tavrodLaunchExitedDuringWait,
  tavrodReadinessWaitCommand,
  parseTavrodReadinessWaitOutput
} from './tavrod-remote-readiness-wait'
import type { TavrodHostTransport } from './tavrod-host-transport'
import { errorMessage } from '../../../shared/errors/error-message'
import {
  execCommand,
  isSshCommandExitError,
  isUnconfirmedSshCommandTermination
} from '../../ssh/remote-exec/remote-exec-command'
import {
  currentTavrodFence,
  isTavrodFenceLost,
  TavrodFenceLostError,
  posixTavrodFenceGuard
} from '../activation/tavrod-activation-fence-scope'
import { tavrodWindowsHomeOpCommand } from './tavrod-remote-windows-node'
import { TAVROD_WINDOWS_FENCE_ARG } from '../host-state/tavrod-windows-host-fence-ops'
import {
  isWindowsRemoteHost,
  type RemoteHostPlatform
} from '../../ssh/remote-host/ssh-remote-platform'

// Pause even after early host answers to avoid a tight retry loop.
const READINESS_RETRY_PAUSE_MS = 1_000

export type TavrodRemoteExecTarget = {
  conn: TavrodHostTransport
  host: RemoteHostPlatform
  signal?: AbortSignal
  /** Locates the runtime store for host-record scripts; required on Windows, unused elsewhere. */
  remoteHome?: string
}

/** A held activation fence must still name this run before any host step. */
export async function execTavrodRemote(
  target: TavrodRemoteExecTarget,
  command: string,
  signal = target.signal
): Promise<string> {
  const fence = currentTavrodFence()
  const run = (line: string): Promise<string> =>
    execCommand(target.conn, line, {
      wrapCommand: target.host.commandDialect !== 'powershell',
      signal
    })
  try {
    if (!fence) {
      return await run(command)
    }
    if (!isWindowsRemoteHost(target.host)) {
      return await run(`${posixTavrodFenceGuard(fence)} ${command}`)
    }
    // Host ops check ownership internally; other commands need a preceding check.
    if (!command.includes(TAVROD_WINDOWS_FENCE_ARG) && target.remoteHome) {
      await run(tavrodWindowsHomeOpCommand(target.host, target.remoteHome, 'fence-check', []))
    }
    return await run(command)
  } catch (error) {
    if (isUnconfirmedSshCommandTermination(error)) {
      throw error
    }
    throw isTavrodFenceLost(error) ? new TavrodFenceLostError() : error
  }
}

/** Only confirmed failures use fallback; unconfirmed failures and lost fences propagate. */
export function execTavrodRemoteOr(
  target: TavrodRemoteExecTarget,
  command: string,
  fallback = ''
): Promise<string> {
  return execTavrodRemote(target, command).catch((error: unknown) => {
    if (isUnconfirmedSshCommandTermination(error) || error instanceof TavrodFenceLostError) {
      throw error
    }
    return fallback
  })
}

/** Recovery paths must finish even when the request that started them was cancelled. */
export function withoutAbortSignal<T extends { signal?: AbortSignal }>(
  options: T
): Omit<T, 'signal'> {
  const { signal: _signal, ...rest } = options
  return rest
}

export async function launchTavrodAndAwaitReadiness(
  target: TavrodRemoteExecTarget & {
    readinessTimeoutMs?: number
    sleep?: (ms: number) => Promise<void>
  },
  spec: TavrodLaunchSpec
): Promise<TavrodReadinessParse> {
  if (isWindowsRemoteHost(target.host)) {
    const slotAnswer = await execTavrodRemote(
      target,
      windowsTavrodLaunchRuntimeCommand(target.host, spec.remoteInstallDir)
    )
    const slotRuntime = readWindowsTavrodSlotRuntime(slotAnswer)
    const slotEntry = readWindowsTavrodSlotEntry(slotAnswer, target.host, spec.remoteInstallDir)
    readWindowsTavrodLaunchReport(
      await windowsLaunchReportOutput(
        target,
        windowsTavrodLaunchCommand(target.host, spec, slotRuntime, slotEntry)
      )
    )
  } else {
    await execTavrodRemote(
      target,
      tavrodLaunchCommand(
        target.host,
        spec,
        target.conn.tavrodLaunchDetach ?? 'nohup',
        (await target.conn.tavrodLaunchEnv?.({ fullVersion: spec.fullVersion })) ?? []
      )
    )
  }
  const deadline = Date.now() + (target.readinessTimeoutMs ?? TAVROD_STARTUP_READINESS_TIMEOUT_MS)
  const sleep = target.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)))
  let last = parseTavrodReadinessOutput('')
  let lastWaitError: unknown
  // Always read once, even if client scheduling outlasted the deadline.
  for (let first = true; first || Date.now() < deadline; first = false) {
    target.signal?.throwIfAborted()
    const waitSeconds = Math.min(
      TAVROD_READINESS_WAIT_MAX_SECONDS,
      Math.ceil((deadline - Date.now()) / 1000)
    )
    let output: string
    try {
      output = await execTavrodRemote(
        target,
        tavrodReadinessWaitCommand(target.host, spec.remoteInstallDir, waitSeconds)
      )
    } catch (error) {
      if (
        (error instanceof Error && error.name === 'AbortError') ||
        isUnconfirmedSshCommandTermination(error) ||
        error instanceof TavrodFenceLostError
      ) {
        throw error
      }
      // Failed reads do not prove launch failure; stopping here could kill a healthy candidate.
      lastWaitError = error
      console.warn(`[tavrod] readiness wait failed; retrying: ${errorMessage(error)}`)
      await sleep(READINESS_RETRY_PAUSE_MS)
      continue
    }
    target.signal?.throwIfAborted()
    lastWaitError = undefined
    last = parseTavrodReadinessWaitOutput(target.host, output)
    // An exited launch answers as the deadline would, so callers attach the same log tail.
    if (last.state !== 'pending' || tavrodLaunchExitedDuringWait(target.host, output)) {
      return last
    }
    await sleep(READINESS_RETRY_PAUSE_MS)
  }
  if (lastWaitError !== undefined) {
    throw lastWaitError
  }
  return last
}

/** The launcher writes its report before exiting nonzero, so a failed launch still names its cause. */
async function windowsLaunchReportOutput(
  target: TavrodRemoteExecTarget,
  command: string
): Promise<string> {
  try {
    return await execTavrodRemote(target, command)
  } catch (error) {
    // Without a report the command error carries the better diagnostic.
    if (isSshCommandExitError(error) && hasWindowsTavrodLaunchReport(error.stdout)) {
      return error.stdout
    }
    throw error
  }
}
