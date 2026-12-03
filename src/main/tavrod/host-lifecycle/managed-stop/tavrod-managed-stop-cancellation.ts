import { rmSync } from 'node:fs'
import type {
  TavrodManagedStopCancellation,
  TavrodManagedStopRequest
} from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-stop-request'
import { claimTavrodManagedStopDecision } from './tavrod-managed-stop-decision'
import {
  tavrodManagedStopRequestPath,
  readTavrodManagedStopRequest
} from './tavrod-managed-stop-request'

/** Dispatched stops cannot be canceled; their completion verdict remains authoritative. */
export function cancelTavrodManagedStop(
  request: TavrodManagedStopRequest
): TavrodManagedStopCancellation['outcome'] {
  const outcome = claimTavrodManagedStopDecision(request, 'canceled')
  if (outcome === 'canceled') {
    withdrawTavrodManagedStopRequest(request)
  }
  return outcome
}

export function withdrawTavrodManagedStopRequest(request: TavrodManagedStopRequest): void {
  const path = tavrodManagedStopRequestPath(request.instance)
  try {
    if (readTavrodManagedStopRequest(path).transactionId === request.transactionId) {
      rmSync(path, { force: true })
    }
  } catch {
    // The persisted decision fences this transaction even if its request is gone.
  }
}
