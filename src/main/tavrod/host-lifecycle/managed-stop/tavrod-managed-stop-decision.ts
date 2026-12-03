// Exclusive hard links arbitrate stop versus cancel; cancel cannot succeed once dispatch wins.
import { linkSync, rmSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { writeDurableSecureJsonFile } from '../../../../shared/secure-storage/secure-file'
import {
  TavrodManagedStopDecisionSchema,
  TavrodManagedStopRequestSchema,
  type TavrodManagedStopDecision,
  type TavrodManagedStopRequest
} from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-stop-request'
import { tavrodStopReceiptPath, readTavrodStopReceipt } from './tavrod-completed-stop-receipt'
import { hasErrorCode } from '../../../daemon/endpoint/identity/daemon-process-inspection'

type TavrodManagedStopDecisionValue = TavrodManagedStopDecision['decision']

export function readTavrodManagedStopDecision(
  request: TavrodManagedStopRequest
): TavrodManagedStopDecisionValue | null {
  return readTavrodStopReceipt(request, 'decision', TavrodManagedStopDecisionSchema)?.decision ?? null
}

export function claimTavrodManagedStopDecision(
  input: TavrodManagedStopRequest,
  decision: TavrodManagedStopDecisionValue
): TavrodManagedStopDecisionValue {
  const request = TavrodManagedStopRequestSchema.parse(input)
  const path = tavrodStopReceiptPath(request, 'decision')
  const staged = `${path}.${process.pid}.${randomUUID()}.staged`
  const record: TavrodManagedStopDecision = {
    schemaVersion: 1,
    kind: 'tavrod_managed_stop_decision',
    request,
    decision
  }
  if (!writeDurableSecureJsonFile(staged, record)) {
    rmSync(staged, { force: true })
    throw new Error('tavrod_managed_stop_decision_permissions_unconfirmed')
  }
  try {
    linkSync(staged, path)
    return decision
  } catch (error) {
    if (!hasErrorCode(error, 'EEXIST')) {
      throw error
    }
    const standing = readTavrodManagedStopDecision(request)
    if (!standing) {
      throw new Error('tavrod_managed_stop_decision_unverifiable')
    }
    return standing
  } finally {
    rmSync(staged, { force: true })
  }
}
