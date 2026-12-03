/** Resume through the original readiness gate before undoing: the candidate may already serve changed state, and stopping it could require operator consent before anything can serve again. */
import type { ServeReadiness } from '../../server/serve-readiness'
import { withActivatedVersion } from './tavrod-activation-record'
import { writeTavrodActivationRecord } from './tavrod-activation-record-store'
import type { TavrodActivateTransaction } from './tavrod-activation-transaction'
import { writeTavrodActivationTransaction } from './tavrod-activation-transaction-store'
import { withTavrodActivationCandidateReady } from './tavrod-activation-transaction-transitions'
import { TavrodActiveReadinessError } from './tavrod-active-readiness'
import { tavrodLivenessProvenExited } from '../install/tavrod-remote-launch'
import {
  TAVROD_RECOVERY_CHANGED_STATE_CODE,
  type TavrodManagedRefusal
} from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import {
  ensureTavrodSlotServing,
  tavrodSlotDir,
  resolveTavrodSlotIdentity,
  slotLiveness
} from './tavrod-recovery-slot'
import type { TavrodIncumbentRecoveryOptions } from './tavrod-incumbent-recovery'
import { isTavrodLaunchFailure } from './tavrod-launch-failure'

/** Under the held fence, return null (or the candidate's launch failure) for undo; a refusal leaves the host untouched for an operator. */
export async function resumeInterruptedTavrodCandidate(
  options: TavrodIncumbentRecoveryOptions,
  transaction: TavrodActivateTransaction
): Promise<ServeReadiness | TavrodManagedRefusal | { launchFailure: Error } | null> {
  const snapshotState = transaction.snapshot.state
  const incumbent = transaction.recordBefore.active
  if (
    transaction.phase !== 'snapshot-captured' ||
    snapshotState === 'pending' ||
    // A serving incumbent holds the port and instance lock; undo keeps it.
    (incumbent !== null &&
      !tavrodLivenessProvenExited(await slotLiveness(options, tavrodSlotDir(options, incumbent))))
  ) {
    return null
  }
  const candidate = await resolveTavrodSlotIdentity(options, transaction.candidateVersion)
  const candidateLiveness = await slotLiveness(options, candidate.remoteDir)
  // Old journals lack candidate app version, so commit would drop downgrade protection; undo a possibly serving candidate only with consent.
  if (transaction.candidateAppVersion === undefined) {
    if (tavrodLivenessProvenExited(candidateLiveness) || options.acceptChangedState) {
      return null
    }
    if (candidateLiveness === 'UNKNOWN') {
      throw new Error(`Could not tell whether tavrod ${transaction.candidateVersion} is running.`)
    }
    return {
      outcome: 'refused',
      verdict: 'live',
      code: TAVROD_RECOVERY_CHANGED_STATE_CODE,
      reason:
        `An older Tavro left version ${transaction.candidateVersion} running without finishing ` +
        'its update, and did not record which app started it, so it was neither committed nor ' +
        'stopped. Recover to stop it, restore the prelaunch snapshot and restart the previous ' +
        'build; what it changed is discarded.'
    }
  }
  // Undo must rule out an unprovable candidate before starting another slot.
  if (candidateLiveness === 'UNKNOWN') {
    return null
  }
  let readiness: ServeReadiness
  try {
    readiness = await ensureTavrodSlotServing(options, candidate)
  } catch (error) {
    // Only candidate evidence permits undo; unanswered hosts retain the fence.
    if (error instanceof TavrodActiveReadinessError && error.verdict !== 'unverifiable') {
      // Undo still follows; the failed candidate launch is a failed run all the same.
      return isTavrodLaunchFailure(error) ? { launchFailure: error } : null
    }
    throw error
  }
  const now = new Date()
  const recordAfter = withActivatedVersion(
    transaction.recordBefore,
    transaction.candidateVersion,
    snapshotState === 'captured'
      ? {
          dirName: transaction.snapshot.dirName,
          takenBeforeVersion: transaction.candidateVersion,
          readableByVersion: incumbent,
          takenAt: transaction.startedAt
        }
      : null,
    now,
    transaction.candidateAppVersion ?? undefined
  )
  await writeTavrodActivationTransaction(
    options,
    withTavrodActivationCandidateReady(transaction, recordAfter, now)
  )
  await writeTavrodActivationRecord(options, recordAfter)
  return readiness
}
