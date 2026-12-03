// Reconcile interrupted transactions to the recorded slot and state; retain the fence whenever ownership remains unproven.
import type { ServeReadiness } from '../../server/serve-readiness'
import {
  planTavrodTransactionRecovery,
  type TavrodActivationTransaction
} from './tavrod-activation-transaction'
import { readTavrodActivationTransaction } from './tavrod-activation-transaction-store'
import {
  readTavrodActivationRecord,
  writeTavrodActivationRecord
} from './tavrod-activation-record-store'
import {
  tavrodActivationFenceExists,
  withStaleTavrodActivationRecoveryLock
} from './tavrod-activation-lock'
import { RemoteInstallLockBusyError } from '../install/remote-install-lock'
import { ensureTavrodSlotServing, resolveTavrodSlotIdentity } from './tavrod-recovery-slot'
import { reconcileTavrodDecommission } from '../lifecycle/tavrod-decommission-recovery'
import {
  recoverTavrodIncumbent,
  type TavrodIncumbentRecoveryOptions
} from './tavrod-incumbent-recovery'
import type { TavrodManagedRefusal } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import { resumeInterruptedTavrodCandidate } from './tavrod-interrupted-candidate-resume'
import { errorMessage } from '../../../shared/errors/error-message'
import { isTavrodLaunchFailure } from './tavrod-launch-failure'

export type TavrodActivationRecoveryResult =
  | { outcome: 'none' }
  | { outcome: 'pending'; code: string; reason: string }
  | {
      outcome: 'recovered'
      resolution: 'committed' | 'restored-incumbent'
      activeVersion: string | null
      readiness: ServeReadiness | null
    }
  /** A launch failure behind an unverifiable refusal still ended a run. */
  | (TavrodManagedRefusal & { launchFailure?: Error })

type TavrodActivationRecoveryOptions = TavrodIncumbentRecoveryOptions

export const TAVROD_RECOVERY_UNVERIFIABLE_CODE = 'tavrod_recovery_unverifiable'

/** Both pre-fence answers, read moments ago on this connect; they only skip the same two reads. */
export type TavrodActivationIdlePreRead = { transactionAbsent: boolean; fenceOpen: boolean }

export async function recoverInterruptedTavrodActivation(
  options: TavrodActivationRecoveryOptions,
  preRead?: TavrodActivationIdlePreRead
): Promise<TavrodActivationRecoveryResult> {
  if (preRead?.transactionAbsent && preRead.fenceOpen) {
    return { outcome: 'none' }
  }
  try {
    if (
      !(await readTavrodActivationTransaction(options)) &&
      !(await tavrodActivationFenceExists(options))
    ) {
      return { outcome: 'none' }
    }
    return await withStaleTavrodActivationRecoveryLock(options, async (lock) => {
      const transaction = await readTavrodActivationTransaction(options)
      if (!transaction) {
        // Interrupted release can remove the journal before the fence; finishing release is enough.
        return { outcome: 'none' }
      }
      const result = await reconcileTavrodTransaction(options, transaction)
      if (result.outcome !== 'recovered') {
        lock.retain()
      }
      return result
    })
  } catch (error) {
    if (error instanceof RemoteInstallLockBusyError) {
      return {
        outcome: 'pending',
        code: 'tavrod_recovery_transaction_still_fresh',
        reason:
          'The activation fence is held by a run that may still be working. Retry after the ' +
          'install lock recovery window.'
      }
    }
    return {
      outcome: 'refused',
      verdict: 'unverifiable',
      code: TAVROD_RECOVERY_UNVERIFIABLE_CODE,
      reason:
        `The interrupted activation could not be reconciled safely: ${errorMessage(error)} ` +
        'The host remains fenced.',
      ...(isTavrodLaunchFailure(error) ? { launchFailure: error } : {})
    }
  }
}

/** Requires a held fence; unverifiable steps throw to preserve it. */
async function reconcileTavrodTransaction(
  options: TavrodActivationRecoveryOptions,
  transaction: TavrodActivationTransaction
): Promise<TavrodActivationRecoveryResult> {
  const plan = planTavrodTransactionRecovery(transaction, await readTavrodActivationRecord(options))
  if (plan.action === 'refuse') {
    return { outcome: 'refused', verdict: 'unverifiable', code: plan.code, reason: plan.reason }
  }
  if (
    plan.action === 'confirm-decommissioned' ||
    plan.action === 'resume-stop' ||
    plan.action === 'keep-serving'
  ) {
    return reconcileTavrodDecommission(options, plan)
  }
  if (plan.action === 'finish-commit') {
    await writeTavrodActivationRecord(options, plan.record)
  }
  if (plan.action === 'stabilize-committed' || plan.action === 'finish-commit') {
    const activeVersion = plan.action === 'finish-commit' ? plan.record.active : plan.activeVersion
    if (!activeVersion) {
      throw new Error('The committed activation record has no active version.')
    }
    const identity = await resolveTavrodSlotIdentity(options, activeVersion)
    return {
      outcome: 'recovered',
      resolution: 'committed',
      activeVersion,
      readiness: await ensureTavrodSlotServing(options, identity)
    }
  }
  let launchFailure: Error | undefined
  if (transaction.operation === 'activate' && plan.launchedVersion) {
    const readiness = await resumeInterruptedTavrodCandidate(options, transaction)
    if (readiness && 'outcome' in readiness) {
      return readiness
    }
    if (readiness && 'launchFailure' in readiness) {
      launchFailure = readiness.launchFailure
    } else if (readiness) {
      return {
        outcome: 'recovered',
        resolution: 'committed',
        activeVersion: transaction.candidateVersion,
        readiness
      }
    }
  }
  const recovery = await recoverTavrodIncumbent(options, {
    transactionStartedAt: transaction.startedAt,
    launchedVersion: plan.launchedVersion,
    incumbent: plan.activeVersion
      ? await resolveTavrodSlotIdentity(options, plan.activeVersion)
      : null,
    restoreState: plan.restoreState,
    launchedFromState: plan.launchedFromState
  })
  return recovery.outcome === 'refused'
    ? { ...recovery, ...(launchFailure ? { launchFailure } : {}) }
    : {
        outcome: 'recovered',
        resolution: 'restored-incumbent',
        activeVersion: plan.activeVersion,
        readiness: recovery.readiness
      }
}
