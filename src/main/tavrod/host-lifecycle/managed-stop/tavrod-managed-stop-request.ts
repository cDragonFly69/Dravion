import { createHash } from 'node:crypto'
import { lstatSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { readNodeFileSyncWithinLimit } from '../../../../shared/file-content/node-bounded-file-reader'
import {
  TAVROD_MANAGED_STOP_REQUEST_MAX_BYTES,
  TAVROD_MANAGED_STOP_REQUEST_PREFIX,
  TavrodManagedStopRequestSchema,
  type TavrodManagedStopContext,
  type TavrodManagedStopInstance,
  type TavrodManagedStopRequest
} from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-stop-request'
import {
  readTavrodInstanceLockRecord,
  type TavrodLockRecord
} from '../../instance-lock/tavrod-instance-lock-record'

/** Nonce-scoped paths prevent requests from addressing a previous instance. */
export function tavrodManagedStopRequestPath(instance: TavrodManagedStopInstance): string {
  const digest = createHash('sha256').update(instance.nonce).digest('hex')
  return join(dirname(instance.lockPath), `${TAVROD_MANAGED_STOP_REQUEST_PREFIX}.${digest}`)
}

export function readTavrodManagedStopRequest(path: string): TavrodManagedStopRequest {
  if (!lstatSync(path).isFile()) {
    throw new Error('tavrod_managed_stop_request_not_regular_file')
  }
  const { buffer } = readNodeFileSyncWithinLimit(path, TAVROD_MANAGED_STOP_REQUEST_MAX_BYTES)
  return TavrodManagedStopRequestSchema.parse(JSON.parse(buffer.toString('utf8')))
}

function sameTavrodManagedStopInstance(
  left: TavrodManagedStopInstance,
  right: Pick<TavrodManagedStopInstance, 'pid' | 'startedAtMs' | 'nonce'>
): boolean {
  return (
    left.pid === right.pid && left.startedAtMs === right.startedAtMs && left.nonce === right.nonce
  )
}

export function tavrodInstanceLockNames(instance: TavrodManagedStopInstance): boolean {
  return readTavrodInstanceLockNaming(instance) !== null
}

export function readTavrodInstanceLockNaming(
  instance: TavrodManagedStopInstance
): TavrodLockRecord | null {
  if (!lstatSync(instance.lockPath).isFile()) {
    return null
  }
  const record = readTavrodInstanceLockRecord(instance.lockPath)
  return record !== null && sameTavrodManagedStopInstance(instance, record) ? record : null
}

export function validateTavrodManagedStopRequest(
  context: TavrodManagedStopContext,
  requestPath: string
): TavrodManagedStopRequest {
  const request = readTavrodManagedStopRequest(requestPath)
  if (
    request.version !== context.version ||
    request.runtimeId !== context.runtimeId ||
    // Windows clients and servers may use different separators for the same lock.
    resolve(request.instance.lockPath) !== resolve(context.instance.lockPath) ||
    !sameTavrodManagedStopInstance(request.instance, context.instance)
  ) {
    throw new Error('tavrod_managed_stop_request_identity_mismatch')
  }
  if (!tavrodInstanceLockNames(context.instance)) {
    throw new Error('tavrod_managed_stop_instance_lock_changed')
  }
  return request
}
