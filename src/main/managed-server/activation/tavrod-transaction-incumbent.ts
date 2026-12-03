import type { TavrodActivationLockControl } from './tavrod-activation-lock'
import type { TavrodSnapshotVerdict } from './tavrod-activation-transaction'
import { tavrodStopFreedTheHost } from '../install/tavrod-remote-process-control'
import { withoutAbortSignal } from '../install/tavrod-remote-runtime-control'
import {
  launchTavrodSlot,
  stopTavrodSlot,
  TAVROD_SLOT_STOP_WAIT_SECONDS,
  type TavrodSlotIdentity,
  type TavrodSlotOptions
} from './tavrod-recovery-slot'
import { recoverTavrodIncumbent } from './tavrod-incumbent-recovery'
import { errorMessage } from '../../../shared/errors/error-message'

/** Return null on proven exit; otherwise retain the fence when a delivered stop may still change the host. */
export async function stopTransactionIncumbent(
  options: TavrodSlotOptions,
  incumbent: TavrodSlotIdentity,
  lock: TavrodActivationLockControl
): Promise<{ reason: string; stopMayBeUnderway: boolean } | null> {
  const stopped = await stopTavrodSlot(options, incumbent.remoteDir, false)
  if (tavrodStopFreedTheHost(stopped)) {
    return null
  }
  // Only a stop that may have been delivered can still change the host; otherwise nothing happened.
  const stopMayBeUnderway = stopped === 'still-running' || stopped === 'unconfirmed'
  if (stopMayBeUnderway) {
    lock.retain()
  }
  return {
    reason:
      `Could not verify that tavrod ${incumbent.version} exited within ` +
      `${TAVROD_SLOT_STOP_WAIT_SECONDS}s (${stopped}).`,
    stopMayBeUnderway
  }
}

export async function restartAfterSnapshotFailure(
  options: TavrodSlotOptions,
  incumbent: TavrodSlotIdentity,
  lock: TavrodActivationLockControl
): Promise<string> {
  try {
    await launchTavrodSlot(withoutAbortSignal(options), incumbent)
    lock.recovered()
    return `tavrod ${incumbent.version} was restarted and is serving again.`
  } catch (error) {
    lock.retain()
    return `restarting tavrod ${incumbent.version} failed: ${errorMessage(error)} This host requires recovery.`
  }
}

/** Restore changed state and incumbent only after both slots prove exit; refusal retains the fence. */
export async function putTransactionIncumbentBack(
  options: TavrodSlotOptions,
  lock: TavrodActivationLockControl,
  input: {
    transactionStartedAt: string
    launchedVersion: string | null
    incumbent: TavrodSlotIdentity | null
    restoreState: TavrodSnapshotVerdict | null
    launchedFromState?: TavrodSnapshotVerdict | null
  }
): Promise<string | null> {
  try {
    const recovery = await recoverTavrodIncumbent(withoutAbortSignal(options), {
      ...input,
      slotsProvenExited: true
    })
    if (recovery.outcome === 'refused') {
      lock.retain()
      return recovery.reason
    }
    lock.recovered()
    return null
  } catch (error) {
    lock.retain()
    return `Restoring the previous version failed: ${errorMessage(error)} This host requires recovery.`
  }
}

/** Stop the rejected candidate before safely restoring incumbent state. */
export async function restoreAfterRejectedCandidate(
  options: TavrodSlotOptions,
  lock: TavrodActivationLockControl,
  input: {
    launchedDir: string
    launchedVersion: string
    transactionStartedAt: string
    incumbent: TavrodSlotIdentity | null
    restoreState: TavrodSnapshotVerdict | null
    launchedFromState?: TavrodSnapshotVerdict | null
  }
): Promise<string> {
  const { launchedDir, ...restore } = input
  const stopped = await stopTavrodSlot(withoutAbortSignal(options), launchedDir, true).catch(
    (error: unknown) => `unverifiable: ${errorMessage(error)}`
  )
  if (stopped !== 'stopped' && stopped !== 'already-exited') {
    lock.retain()
    return (
      `tavrod ${input.launchedVersion} could not be confirmed stopped (${stopped}), so nothing ` +
      'was restored over state it may still own. This host requires recovery.'
    )
  }
  const failure = await putTransactionIncumbentBack(options, lock, restore)
  return (
    failure ??
    (input.incumbent
      ? `tavrod ${input.incumbent.version} was restarted and is serving again.`
      : 'No previous version was active, so this host is now serving nothing.')
  )
}
