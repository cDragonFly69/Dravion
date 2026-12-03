// Only process-exited may commit; dispatched phases nest under prepared for released readers.
import {
  serializeTavrodActivationRecord,
  withDeactivatedVersion,
  withDeactivatedVersionCommitted,
  type TavrodActivationRecord
} from '../activation/tavrod-activation-record'
import { TAVROD_ACTIVATION_TRANSACTION_SCHEMA_VERSION } from '../activation/tavrod-activation-transaction-schema'
import type { TavrodManagedStopRequest } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-stop-request'

export type TavrodDecommissionTransaction = {
  schemaVersion: typeof TAVROD_ACTIVATION_TRANSACTION_SCHEMA_VERSION
  transactionId: string
  operation: 'decommission'
  phase: 'prepared' | 'stop-dispatched' | 'process-exited'
  startedAt: string
  updatedAt: string
  activeVersion: string
  recordBefore: TavrodActivationRecord
  recordAfter: TavrodActivationRecord
  request: TavrodManagedStopRequest | null
}

/** Released desktops drop this field. */
type TavrodDecommissionDispatch = {
  phase: 'stop-dispatched' | 'process-exited'
  request: TavrodManagedStopRequest
}

type TavrodDecommissionJournal = Omit<TavrodDecommissionTransaction, 'phase' | 'request'> & {
  phase: 'prepared'
  request: null
  dispatched?: TavrodDecommissionDispatch
}

export type TavrodDecommissionRecoveryPlan =
  | { action: 'confirm-decommissioned'; version: string; record: TavrodActivationRecord | null }
  /** Completion or cancellation must settle a possibly delivered request. */
  | { action: 'resume-stop'; request: TavrodManagedStopRequest; record: TavrodActivationRecord }
  | { action: 'keep-serving'; version: string }

export function createTavrodDecommissionTransaction(options: {
  transactionId: string
  recordBefore: TavrodActivationRecord & { active: string }
  now: Date
}): TavrodDecommissionTransaction {
  const timestamp = options.now.toISOString()
  return {
    schemaVersion: TAVROD_ACTIVATION_TRANSACTION_SCHEMA_VERSION,
    transactionId: options.transactionId,
    operation: 'decommission',
    phase: 'prepared',
    startedAt: timestamp,
    updatedAt: timestamp,
    activeVersion: options.recordBefore.active,
    recordBefore: options.recordBefore,
    recordAfter: withDeactivatedVersion(options.recordBefore),
    request: null
  }
}

export function withTavrodDecommissionStopDispatched(
  transaction: TavrodDecommissionTransaction,
  request: TavrodManagedStopRequest,
  now: Date
): TavrodDecommissionTransaction {
  return { ...transaction, phase: 'stop-dispatched', updatedAt: now.toISOString(), request }
}

export function withTavrodDecommissionProcessExited(
  transaction: TavrodDecommissionTransaction,
  now: Date
): TavrodDecommissionTransaction {
  return { ...transaction, phase: 'process-exited', updatedAt: now.toISOString() }
}

/** Keep top-level prepared so released readers relaunch the recorded build instead of downgrading.
 * Their parser drops dispatched; their completed-stop path loses activeAppVersion protection. */
export function tavrodDecommissionJournal(
  transaction: TavrodDecommissionTransaction
): TavrodDecommissionJournal {
  const { phase, request, ...rest } = transaction
  return phase === 'prepared' || !request
    ? { ...rest, phase: 'prepared', request: null }
    : { ...rest, phase: 'prepared', request: null, dispatched: { phase, request } }
}

export function tavrodDecommissionTransactionDefect(
  transaction: TavrodDecommissionTransaction
): string | null {
  if (transaction.recordBefore.active !== transaction.activeVersion) {
    return 'decommission version does not match recordBefore'
  }
  if (
    serializeTavrodActivationRecord(transaction.recordAfter) !==
    serializeTavrodActivationRecord(withDeactivatedVersion(transaction.recordBefore))
  ) {
    return 'recordAfter is not the deactivated recordBefore'
  }
  if (transaction.request && transaction.request.version !== transaction.activeVersion) {
    return 'stop request names another version'
  }
  return null
}

export function planTavrodDecommissionRecovery(
  transaction: TavrodDecommissionTransaction,
  committed: boolean
): TavrodDecommissionRecoveryPlan {
  if (committed) {
    return { action: 'confirm-decommissioned', version: transaction.activeVersion, record: null }
  }
  if (transaction.phase === 'process-exited') {
    return {
      action: 'confirm-decommissioned',
      version: transaction.activeVersion,
      record: committedTavrodDecommissionRecord(transaction)
    }
  }
  if (transaction.phase === 'stop-dispatched' && transaction.request) {
    return {
      action: 'resume-stop',
      request: transaction.request,
      record: committedTavrodDecommissionRecord(transaction)
    }
  }
  return { action: 'keep-serving', version: transaction.activeVersion }
}

/** Preserve advisory fields alongside the journaled recordAfter. */
export function committedTavrodDecommissionRecord(
  transaction: TavrodDecommissionTransaction
): TavrodActivationRecord {
  return withDeactivatedVersionCommitted(transaction.recordBefore)
}
