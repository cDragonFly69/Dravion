// Request shutdown without signaling; only kernel identity, owner change or PID absence proves exit.
import { setTimeout as delay } from 'node:timers/promises'
import { writeDurableSecureJsonFile } from '../../../../shared/secure-storage/secure-file'
import {
  TavrodManagedStopRequestSchema,
  tavrodManagedStopRequestKey,
  type TavrodManagedStopInstance,
  type TavrodManagedStopRequest,
  type TavrodManagedStopVerdict
} from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-stop-request'
import {
  compareTavrodProcessIdentity,
  recordedTavrodProcessIncarnation,
  type TavrodProcessIdentityReaders,
  type TavrodRecordedIdentity
} from '../../instance-lock/tavrod-process-start-time'
import { getPsProcessIdentityAsync } from '../../../daemon/endpoint/identity/daemon-process-identity-query'
import {
  hasErrorCode,
  inspectProcessSignal
} from '../../../daemon/endpoint/identity/daemon-process-inspection'
import { persistTavrodCompletedStopReceipt } from './tavrod-completed-stop-receipt'
import { readTavrodManagedStopDecision } from './tavrod-managed-stop-decision'
import { withdrawTavrodManagedStopRequest } from './tavrod-managed-stop-cancellation'
import {
  tavrodInstanceLockNames,
  tavrodManagedStopRequestPath,
  readTavrodInstanceLockNaming,
  readTavrodManagedStopRequest
} from './tavrod-managed-stop-request'
import {
  TAVROD_STOP_COMPLETION_POLL_ATTEMPTS,
  TAVROD_STOP_COMPLETION_POLL_MS
} from './tavrod-stop-deadlines'

type TavrodProcessProbe = (pid: number) => 'alive' | 'missing' | 'unverifiable'

export type TavrodManagedStopCompletionOptions = TavrodProcessIdentityReaders & {
  probeProcess?: TavrodProcessProbe
  sleep?: () => Promise<void>
  attempts?: number
  now?: () => Date
}

function defaultProbe(pid: number): ReturnType<TavrodProcessProbe> {
  const signal = inspectProcessSignal(pid)
  // EPERM proves some process holds the PID; it cannot prove ours exited.
  return signal === 'occupied' ? 'alive' : signal === 'missing' ? 'missing' : 'unverifiable'
}

async function observeInstance(
  instance: TavrodManagedStopInstance,
  recorded: TavrodRecordedIdentity,
  options: TavrodManagedStopCompletionOptions
): Promise<TavrodManagedStopVerdict> {
  const probe = (options.probeProcess ?? defaultProbe)(instance.pid)
  if (probe !== 'alive') {
    return probe === 'missing' ? 'exited' : 'unverifiable'
  }
  // macOS reads start time by forking setuid ps: run it async so polls never block this loop.
  // Linux procfs, Windows kernel reads and recorded incarnations stay with the sync readers.
  const startedAtMs =
    process.platform !== 'darwin' ||
    options.startedAtMs ||
    recordedTavrodProcessIncarnation(recorded)
      ? undefined
      : ((await getPsProcessIdentityAsync(instance.pid))?.startedAtMs ?? null)
  // Wall-clock drift alone cannot prove PID reuse.
  const identity = compareTavrodProcessIdentity(
    instance.pid,
    recorded,
    startedAtMs === undefined ? options : { ...options, startedAtMs: () => startedAtMs }
  )
  return identity === 'differs' ? 'exited' : identity === 'unproven' ? 'unverifiable' : 'live'
}

/** Recover incarnation data from the lock for older clients that omit it. */
function recordedIdentity(instance: TavrodManagedStopInstance): TavrodRecordedIdentity {
  if (recordedTavrodProcessIncarnation(instance)) {
    return instance
  }
  let record: TavrodRecordedIdentity | null = null
  try {
    record = readTavrodInstanceLockNaming(instance)
  } catch {
    return instance
  }
  if (!record) {
    return instance
  }
  return { ...instance, ...recordedTavrodProcessIncarnation(record), identity: record.identity }
}

export async function completeTavrodManagedStop(
  input: TavrodManagedStopRequest,
  options: TavrodManagedStopCompletionOptions = {}
): Promise<TavrodManagedStopVerdict> {
  const request = TavrodManagedStopRequestSchema.parse(input)
  const attempts = options.attempts ?? TAVROD_STOP_COMPLETION_POLL_ATTEMPTS
  if (!Number.isSafeInteger(attempts) || attempts < 1 || attempts > 240) {
    throw new Error('tavrod_managed_stop_invalid_attempts')
  }
  const completed = (): 'exited' => {
    persistTavrodCompletedStopReceipt(request, (options.now ?? (() => new Date()))())
    return 'exited'
  }
  const recorded = recordedIdentity(request.instance)
  let verdict = await observeInstance(request.instance, recorded, options)
  if (verdict !== 'live') {
    return verdict === 'exited' ? completed() : verdict
  }
  if (!lockStillNamesInstance(request.instance)) {
    // A live process that relinquished its lock is no longer ours to address.
    return 'unverifiable'
  }
  if (readTavrodManagedStopDecision(request) === 'canceled') {
    return 'live'
  }
  const requestPath = tavrodManagedStopRequestPath(request.instance)
  if (!existingRequestMatches(requestPath, request)) {
    return 'unverifiable'
  }
  if (!writeDurableSecureJsonFile(requestPath, request)) {
    throw new Error('tavrod_managed_stop_request_permissions_unconfirmed')
  }
  // A cancel between the first check and write had no request file to remove.
  if (readTavrodManagedStopDecision(request) === 'canceled') {
    withdrawTavrodManagedStopRequest(request)
    return 'live'
  }
  for (let attempt = 0; attempt < attempts; attempt++) {
    await (options.sleep ?? (() => delay(TAVROD_STOP_COMPLETION_POLL_MS)))()
    verdict = await observeInstance(request.instance, recorded, options)
    if (verdict !== 'live') {
      return verdict === 'exited' ? completed() : verdict
    }
  }
  return 'live'
}

function lockStillNamesInstance(instance: TavrodManagedStopInstance): boolean {
  try {
    return tavrodInstanceLockNames(instance)
  } catch {
    return false
  }
}

function existingRequestMatches(path: string, request: TavrodManagedStopRequest): boolean {
  try {
    return (
      tavrodManagedStopRequestKey(readTavrodManagedStopRequest(path)) ===
      tavrodManagedStopRequestKey(request)
    )
  } catch (error) {
    return hasErrorCode(error, 'ENOENT')
  }
}
