// Readiness and instance-lock records must agree before the slot's own build requests a stop.
import { randomUUID } from 'node:crypto'
import { quotePosixShell } from '../../../shared/shell/launch/shell-argument-quoting'
import { selectTavrodSlotRuntimeCommand } from '../install/tavrod-remote-runtime'
import {
  parseTavrodReadinessWaitOutput,
  readTavrodReadinessNowCommand
} from '../install/tavrod-remote-readiness-wait'
import { execTavrodRemote } from '../install/tavrod-remote-runtime-control'
import { readBoundedTavrodRemoteRecord } from '../install/tavrod-remote-record-file'
import { tavrodSlotDir, type TavrodSlotOptions } from '../activation/tavrod-recovery-slot'
import { isWindowsRemoteHost, joinRemotePath } from '../../ssh/remote-host/ssh-remote-platform'
import { isUnconfirmedSshCommandTermination } from '../../ssh/remote-exec/remote-exec-command'
import {
  tavrodWindowsNodeCommandLine,
  tavrodWindowsSlotOpCommand,
  readTavrodWindowsEncodedAnswer
} from '../install/tavrod-remote-windows-node'
import { TAVROD_WINDOWS_RUNTIME_MARKER } from '../host-state/tavrod-windows-host-script'
import { TAVROD_LOCK_FILE_NAME } from '../../tavrod/instance-lock/tavrod-instance-lock'
import { parseTavrodInstanceLockRecord } from '../../tavrod/instance-lock/tavrod-instance-lock-record'
import {
  TAVROD_CANCEL_MANAGED_STOP_FLAG,
  TAVROD_COMPLETE_MANAGED_STOP_FLAG,
  TAVROD_MANAGED_STOP_REQUEST_FILE_FLAG,
  TAVROD_STOP_REQUESTS_CAPABILITY,
  TavrodManagedStopCancellationSchema,
  TavrodManagedStopCompletionSchema,
  type TavrodManagedStopCancellation,
  type TavrodManagedStopCompletion,
  type TavrodManagedStopContext,
  type TavrodManagedStopRequest
} from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-stop-request'

const LOCK_RECORD_MAX_BYTES = 64 * 1024

export type TavrodManagedStopTarget =
  | { state: 'ready'; context: TavrodManagedStopContext }
  | { state: 'refused'; verdict: 'unverifiable'; code: string; reason: string }

function refused(code: string, reason: string): TavrodManagedStopTarget {
  return { state: 'refused', verdict: 'unverifiable', code, reason }
}

export async function readRemoteTavrodManagedStopTarget(
  options: TavrodSlotOptions,
  version: string
): Promise<TavrodManagedStopTarget> {
  const slotDir = tavrodSlotDir(options, version)
  const readiness = parseTavrodReadinessWaitOutput(
    options.host,
    await execTavrodRemote(options, readTavrodReadinessNowCommand(options.host, slotDir))
  )
  if (readiness.state !== 'ready' || !readiness.readiness.health) {
    return refused(
      'tavrod_managed_stop_readiness_unverifiable',
      `tavrod ${version} has no readable readiness record, so the running instance is unknown.`
    )
  }
  const { health, runtimeId } = readiness.readiness
  if (health.stopRequests !== TAVROD_STOP_REQUESTS_CAPABILITY) {
    return refused(
      'tavrod_managed_stop_unsupported',
      `tavrod ${version} predates managed stop requests; it can only be stopped by signal.`
    )
  }
  const lockPath = joinRemotePath(options.host, options.userDataDir, TAVROD_LOCK_FILE_NAME)
  const lockRead = await readBoundedTavrodRemoteRecord(options, lockPath, LOCK_RECORD_MAX_BYTES)
  const lock = lockRead.state === 'present' ? parseTavrodInstanceLockRecord(lockRead.raw) : null
  if (!lock || lock.pid !== health.pid || !runtimeId) {
    return refused(
      'tavrod_managed_stop_instance_unverifiable',
      `The instance lock does not name the tavrod ${version} that published readiness.`
    )
  }
  return {
    state: 'ready',
    context: {
      version,
      runtimeId,
      instance: {
        pid: lock.pid,
        startedAtMs: lock.startedAtMs,
        // Newer slots use boot/start ticks to avoid wall-clock drift; older readers drop them.
        ...(lock.linuxStartTicks && lock.bootId
          ? { linuxStartTicks: lock.linuxStartTicks, bootId: lock.bootId }
          : {}),
        nonce: lock.nonce,
        lockPath
      }
    }
  }
}

export async function completeRemoteTavrodManagedStop(
  options: TavrodSlotOptions,
  request: TavrodManagedStopRequest
): Promise<TavrodManagedStopCompletion> {
  return TavrodManagedStopCompletionSchema.parse(
    await runSlotCommand(options, request, TAVROD_COMPLETE_MANAGED_STOP_FLAG)
  )
}

export async function cancelRemoteTavrodManagedStop(
  options: TavrodSlotOptions,
  request: TavrodManagedStopRequest
): Promise<TavrodManagedStopCancellation> {
  return TavrodManagedStopCancellationSchema.parse(
    await runSlotCommand(options, request, TAVROD_CANCEL_MANAGED_STOP_FLAG)
  )
}

// The slot's own build owns its stop-request format.
async function runSlotCommand(
  options: TavrodSlotOptions,
  request: TavrodManagedStopRequest,
  flag: string
): Promise<unknown> {
  const slotDir = tavrodSlotDir(options, request.version)
  const entry = joinRemotePath(options.host, slotDir, 'tavrod.js')
  const output = isWindowsRemoteHost(options.host)
    ? await runWindowsSlotCommand(options, slotDir, entry, request, flag)
    : await execTavrodRemote(
        options,
        `${selectTavrodSlotRuntimeCommand(options.host, slotDir, options.nodePath)} && ` +
          `"$tavrod_runtime" ${quotePosixShell(entry)} ${flag} ${quotePosixShell(JSON.stringify(request))}`
      )
  const line = output
    .trim()
    .split('\n')
    .findLast((candidate) => candidate.trim().startsWith('{'))
  if (!line) {
    throw new Error('tavrod managed stop command returned no verifiable answer')
  }
  const parsed: unknown = JSON.parse(line)
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('tavrod managed stop command returned no verifiable answer')
  }
  if (!('transactionId' in parsed) || parsed.transactionId !== request.transactionId) {
    throw new Error('tavrod managed stop command answered another transaction')
  }
  return parsed
}

// Stage JSON on Windows to avoid two command-line quoting layers.
async function runWindowsSlotCommand(
  options: TavrodSlotOptions,
  slotDir: string,
  entry: string,
  request: TavrodManagedStopRequest,
  flag: string
): Promise<string> {
  const runtime = readTavrodWindowsEncodedAnswer(
    await execTavrodRemote(
      options,
      tavrodWindowsSlotOpCommand(options.host, slotDir, 'slot-runtime', [slotDir])
    ),
    TAVROD_WINDOWS_RUNTIME_MARKER
  )
  if (!runtime) {
    throw new Error('The Windows host did not name the runtime this tavrod slot needs.')
  }
  const staged = joinRemotePath(options.host, slotDir, `.tavrod-stop-command-${randomUUID()}.json`)
  let removeStaged = true
  try {
    await options.conn.writeFile(staged, JSON.stringify(request), {
      hostPlatform: options.host,
      signal: options.signal
    })
    return await execTavrodRemote(
      options,
      tavrodWindowsNodeCommandLine(runtime, [
        entry,
        flag,
        TAVROD_MANAGED_STOP_REQUEST_FILE_FLAG,
        staged
      ])
    )
  } catch (error) {
    // Unconfirmed commands may still be reading the staged request.
    removeStaged = !isUnconfirmedSshCommandTermination(error)
    throw error
  } finally {
    if (removeStaged) {
      await execTavrodRemote(
        options,
        tavrodWindowsSlotOpCommand(options.host, slotDir, 'remove-file', [staged])
      ).catch(() => {})
    }
  }
}
