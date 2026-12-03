import type { TavrodActivationRecord } from './tavrod-activation-record'
import { TAVROD_ACTIVATION_TRANSACTION_SCHEMA_VERSION } from './tavrod-activation-transaction-schema'
import type {
  TavrodActivateTransaction,
  TavrodRollbackTransaction
} from './tavrod-activation-transaction'

export function createTavrodActivationTransaction(options: {
  transactionId: string
  candidateVersion: string
  appVersion?: string
  recordBefore: TavrodActivationRecord
  snapshotDirName: string
  now: Date
}): TavrodActivateTransaction {
  const timestamp = options.now.toISOString()
  return {
    schemaVersion: TAVROD_ACTIVATION_TRANSACTION_SCHEMA_VERSION,
    transactionId: options.transactionId,
    operation: 'activate',
    phase: 'prepared',
    startedAt: timestamp,
    updatedAt: timestamp,
    candidateVersion: options.candidateVersion,
    candidateAppVersion: options.appVersion ?? null,
    recordBefore: options.recordBefore,
    recordAfter: null,
    snapshot: { dirName: options.snapshotDirName, state: 'pending' }
  }
}

export function withTavrodActivationIncumbentStopped(
  transaction: TavrodActivateTransaction,
  now: Date
): TavrodActivateTransaction {
  return {
    ...transaction,
    phase: 'incumbent-stopped',
    updatedAt: now.toISOString()
  }
}

export function withTavrodActivationSnapshot(
  transaction: TavrodActivateTransaction,
  state: 'captured' | 'empty',
  now: Date
): TavrodActivateTransaction {
  return {
    ...transaction,
    phase: 'snapshot-captured',
    updatedAt: now.toISOString(),
    snapshot: { dirName: transaction.snapshot.dirName, state }
  }
}

export function withTavrodActivationCandidateReady(
  transaction: TavrodActivateTransaction,
  recordAfter: TavrodActivationRecord,
  now: Date
): TavrodActivateTransaction {
  return {
    ...transaction,
    phase: 'candidate-ready',
    updatedAt: now.toISOString(),
    recordAfter
  }
}

export function createTavrodRollbackTransaction(options: {
  transactionId: string
  incumbentVersion: string
  targetVersion: string
  recordBefore: TavrodActivationRecord
  recordAfter: TavrodActivationRecord
  rescueDirName: string
  now: Date
}): TavrodRollbackTransaction {
  const timestamp = options.now.toISOString()
  return {
    schemaVersion: TAVROD_ACTIVATION_TRANSACTION_SCHEMA_VERSION,
    transactionId: options.transactionId,
    operation: 'rollback',
    phase: 'prepared',
    startedAt: timestamp,
    updatedAt: timestamp,
    incumbentVersion: options.incumbentVersion,
    targetVersion: options.targetVersion,
    recordBefore: options.recordBefore,
    recordAfter: options.recordAfter,
    rescue: { dirName: options.rescueDirName, state: 'pending' }
  }
}

export function withTavrodRollbackPhase(
  transaction: TavrodRollbackTransaction,
  phase: 'incumbent-stopped' | 'rollback-state-restored' | 'target-ready',
  now: Date
): TavrodRollbackTransaction {
  return { ...transaction, phase, updatedAt: now.toISOString() }
}

export function withTavrodRollbackRescue(
  transaction: TavrodRollbackTransaction,
  state: 'captured' | 'empty',
  now: Date
): TavrodRollbackTransaction {
  return {
    ...transaction,
    phase: 'rescue-captured',
    updatedAt: now.toISOString(),
    rescue: { dirName: transaction.rescue.dirName, state }
  }
}
