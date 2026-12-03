import { lstatSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { z } from 'zod'
import { readNodeFileSyncWithinLimit } from '../../../../shared/file-content/node-bounded-file-reader'
import { writeDurableSecureJsonFile } from '../../../../shared/secure-storage/secure-file'
import { hasErrorCode } from '../../../daemon/endpoint/identity/daemon-process-inspection'
import {
  TAVROD_STOP_RECEIPTS_DIRNAME,
  TavrodCompletedStopReceiptSchema,
  TavrodManagedStopRequestSchema,
  TavrodDaemonRetirementRecordSchema,
  tavrodManagedStopRequestKey,
  type TavrodCompletedStopReceipt,
  type TavrodDaemonRetirementRecord,
  type TavrodManagedStopRequest
} from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-stop-request'

const RECEIPT_MAX_BYTES = 64 * 1024

type ReceiptKind = 'completed' | 'retirement' | 'decision'

export function tavrodStopReceiptPath(request: TavrodManagedStopRequest, kind: ReceiptKind): string {
  const { transactionId, instance } = TavrodManagedStopRequestSchema.parse(request)
  const suffix = kind === 'completed' ? '' : `.${kind}`
  return join(
    dirname(instance.lockPath),
    TAVROD_STOP_RECEIPTS_DIRNAME,
    `${transactionId}${suffix}.json`
  )
}

/** Absent returns null; mismatched request receipts throw. */
export function readTavrodStopReceipt<T extends { request: TavrodManagedStopRequest }>(
  request: TavrodManagedStopRequest,
  kind: ReceiptKind,
  schema: z.ZodType<T>
): T | null {
  const path = tavrodStopReceiptPath(request, kind)
  try {
    if (!lstatSync(path).isFile()) {
      throw new Error('tavrod_stop_receipt_unverifiable')
    }
  } catch (error) {
    if (hasErrorCode(error, 'ENOENT')) {
      return null
    }
    throw error
  }
  const receipt = schema.parse(
    JSON.parse(readNodeFileSyncWithinLimit(path, RECEIPT_MAX_BYTES).buffer.toString('utf8'))
  )
  if (tavrodManagedStopRequestKey(receipt.request) !== tavrodManagedStopRequestKey(request)) {
    throw new Error('tavrod_stop_receipt_mismatch')
  }
  return receipt
}

function writeReceipt(request: TavrodManagedStopRequest, kind: ReceiptKind, receipt: unknown): void {
  if (!writeDurableSecureJsonFile(tavrodStopReceiptPath(request, kind), receipt)) {
    throw new Error('tavrod_stop_receipt_permissions_unconfirmed')
  }
}

export function readTavrodCompletedStopReceipt(
  request: TavrodManagedStopRequest
): TavrodCompletedStopReceipt | null {
  return readTavrodStopReceipt(request, 'completed', TavrodCompletedStopReceiptSchema)
}

/** Persist only after proven exit and fsync even existing receipts.
 * Missing retirement records remain unverifiable. */
export function persistTavrodCompletedStopReceipt(
  request: TavrodManagedStopRequest,
  exitedAt: Date
): TavrodCompletedStopReceipt {
  const parsed = TavrodManagedStopRequestSchema.parse(request)
  const retirement = parsed.retireIdleDaemon
    ? (readTavrodDaemonRetirementRecord(parsed)?.retirement ?? 'unverifiable')
    : undefined
  const receipt = readTavrodCompletedStopReceipt(parsed) ?? {
    schemaVersion: 1 as const,
    kind: 'tavrod_managed_stop_completed' as const,
    request: parsed,
    exitedAt: exitedAt.toISOString(),
    ...(retirement ? { retirement } : {})
  }
  writeReceipt(parsed, 'completed', receipt)
  return receipt
}

export function readTavrodDaemonRetirementRecord(
  request: TavrodManagedStopRequest
): TavrodDaemonRetirementRecord | null {
  return readTavrodStopReceipt(request, 'retirement', TavrodDaemonRetirementRecordSchema)
}

export function persistTavrodDaemonRetirementRecord(
  request: TavrodManagedStopRequest,
  outcome: Pick<TavrodDaemonRetirementRecord, 'retirement' | 'liveSessions' | 'reason'>
): void {
  writeReceipt(request, 'retirement', {
    schemaVersion: 1,
    kind: 'tavrod_managed_stop_retirement',
    request: TavrodManagedStopRequestSchema.parse(request),
    // Name fields explicitly; extra in-process fields would fail the strict schema.
    retirement: outcome.retirement,
    liveSessions: outcome.liveSessions,
    reason: outcome.reason
  })
}
