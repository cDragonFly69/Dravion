import { tavrodRemoteBaseDir } from '../install/tavrod-remote-windows-node'
import { randomUUID } from 'node:crypto'
import type { TavrodRollbackOptions, TavrodRollbackResult } from '../install/tavrod-remote-rollback'
import { isUnconfirmedSshCommandTermination } from '../../ssh/remote-exec/remote-exec-command'
import { withRolledBackVersion } from '../activation/tavrod-activation-record'
import { writeTavrodActivationRecord } from '../activation/tavrod-activation-record-store'
import { launchAndJudgeTavrodSlot } from '../activation/tavrod-candidate-launch-verdict'
import { assessTavrodRollback } from './tavrod-rollback-safety'
import { TAVROD_LOG_FILENAME } from '../install/tavrod-remote-host-support'
import {
  captureTavrodStateSnapshotCommand,
  tavrodRollbackRescueDirName,
  parseTavrodSnapshotCapture,
  parseTavrodSnapshotPresence,
  parseTavrodSnapshotRestore,
  probeTavrodStateSnapshotCommand,
  restoreTavrodStateSnapshotCommand
} from '../host-state/tavrod-state-snapshot'
import {
  newestStateMtimeCommand,
  parseNewestStateMtimeSeconds
} from '../host-state/tavrod-state-newest-mtime'
import { joinRemotePath } from '../../ssh/remote-host/ssh-remote-platform'
import type { TavrodActivationLockControl } from '../activation/tavrod-activation-lock'
import {
  rollbackStartingState,
  type TavrodRollbackTransaction
} from '../activation/tavrod-activation-transaction'
import {
  createTavrodRollbackTransaction,
  withTavrodRollbackPhase,
  withTavrodRollbackRescue
} from '../activation/tavrod-activation-transaction-transitions'
import { writeTavrodActivationTransaction } from '../activation/tavrod-activation-transaction-store'
import { ROLLBACK_STALE_COUNT, rollbackRecountRefusal } from './tavrod-rollback-admission'
import { runFencedStop } from '../activation/tavrod-fenced-stop'
import { execTavrodRemoteOr, withoutAbortSignal } from '../install/tavrod-remote-runtime-control'
import { execTavrodStateMutationOr } from '../host-state/tavrod-state-mutation-exec'
import {
  tavrodSlotDir,
  resolveTavrodSlotIdentity,
  type TavrodSlotIdentity
} from '../activation/tavrod-recovery-slot'
import { tavrodSnapshotPath } from '../activation/tavrod-incumbent-recovery'
import {
  putTransactionIncumbentBack,
  restoreAfterRejectedCandidate
} from '../activation/tavrod-transaction-incumbent'
import {
  readTavrodRollbackBarrierTarget,
  rollbackBarrierRefusal,
  stopIncumbentBehindTerminalBarrier
} from './tavrod-rollback-terminal-barrier'
import { withTavrodLogTail } from '../install/tavrod-remote-log-tail'
import { errorMessage } from '../../../shared/errors/error-message'

async function stateWritesSinceActivation(options: TavrodRollbackOptions): Promise<boolean | null> {
  const activatedAtSeconds = Math.floor(Date.parse(options.record.activatedAt ?? '') / 1000)
  if (!Number.isFinite(activatedAtSeconds)) {
    return null
  }
  const newest = parseNewestStateMtimeSeconds(
    await execTavrodRemoteOr(
      options,
      newestStateMtimeCommand(
        options.host,
        options.userDataDir,
        tavrodRemoteBaseDir(options.host, options.remoteHome)
      )
    )
  )
  return newest === null ? null : newest >= activatedAtSeconds
}

export async function rollbackTavrodLocked(
  options: TavrodRollbackOptions,
  lock: TavrodActivationLockControl
): Promise<TavrodRollbackResult> {
  const now = options.now ?? ((): Date => new Date())
  const snapshot = options.record.snapshot
  const presence = snapshot
    ? parseTavrodSnapshotPresence(
        await execTavrodRemoteOr(
          options,
          probeTavrodStateSnapshotCommand(
            options.host,
            tavrodSnapshotPath(options, snapshot.dirName),
            tavrodRemoteBaseDir(options.host, options.remoteHome)
          )
        )
      )
    : 'absent'
  const safety = assessTavrodRollback({
    record: options.record,
    snapshotPresent: presence === 'unverifiable' ? null : presence === 'present',
    census: options.census,
    targetDaemonProtocol: options.targetDaemonProtocol,
    stateWritesSinceActivation: await stateWritesSinceActivation(options)
  })
  if (safety.safety === 'unsafe') {
    return { outcome: 'refused', code: safety.code, reason: safety.reason }
  }
  if (!snapshot || !options.record.active) {
    return {
      outcome: 'refused',
      code: 'tavrod_rollback_no_active',
      reason: 'No tavrod version is active on this host, so there is nothing to roll back from.'
    }
  }
  let incumbent: TavrodSlotIdentity
  try {
    incumbent = await resolveTavrodSlotIdentity(options, options.record.active)
  } catch (error) {
    if (isUnconfirmedSshCommandTermination(error)) {
      throw error
    }
    return {
      outcome: 'refused',
      code: 'tavrod_rollback_active_identity_unverifiable',
      reason: `The active tavrod identity could not be verified: ${errorMessage(error)} Nothing was changed.`
    }
  }

  const barrierTarget = await readTavrodRollbackBarrierTarget(options, incumbent.version)
  if (barrierTarget.state === 'refused') {
    return { outcome: 'refused', code: barrierTarget.code, reason: barrierTarget.reason }
  }
  const startedAt = now()
  let transaction: TavrodRollbackTransaction = createTavrodRollbackTransaction({
    transactionId: randomUUID(),
    incumbentVersion: incumbent.version,
    targetVersion: safety.target,
    recordBefore: options.record,
    recordAfter: withRolledBackVersion(options.record, startedAt),
    rescueDirName: tavrodRollbackRescueDirName(incumbent.version, startedAt.getTime()),
    now: startedAt
  })
  const fenced = await runFencedStop({
    recountCensus: options.recountCensus,
    releaseIncumbentAdmission: options.releaseIncumbentAdmission,
    now: () => now().getTime(),
    refuse: rollbackRecountRefusal,
    prepare: () => writeTavrodActivationTransaction(options, transaction),
    stale: () => ROLLBACK_STALE_COUNT,
    stop: async () => {
      lock.retainOnError()
      // Cancellation after mutation could strand a stopped host; finish or recover instead.
      options = withoutAbortSignal(options)
      // Pre-lock census can go stale; the fenced stop supplies the terminal-safety proof.
      return stopIncumbentBehindTerminalBarrier(
        options,
        transaction.transactionId,
        barrierTarget.context
      )
    },
    // Withdrawn stops leave the incumbent serving and needing admission reopened.
    stopMayHaveBeenSent: (barrier) => barrier.state !== 'withdrawn'
  })
  if ('refused' in fenced) {
    return fenced.refused
  }
  const blocked = rollbackBarrierRefusal(fenced.stopped)
  if (blocked) {
    if (blocked.retainFence) {
      lock.retain()
    }
    const recovered = blocked.restartIncumbent
      ? ` ${await putIncumbentBack(options, lock, transaction, incumbent)}`
      : ''
    return { outcome: blocked.outcome, code: blocked.code, reason: blocked.reason + recovered }
  }
  transaction = withTavrodRollbackPhase(transaction, 'incumbent-stopped', now())
  await writeTavrodActivationTransaction(options, transaction)

  const rescue = parseTavrodSnapshotCapture(
    await execTavrodStateMutationOr(
      options,
      captureTavrodStateSnapshotCommand(
        options.host,
        options.userDataDir,
        tavrodSnapshotPath(options, transaction.rescue.dirName),
        tavrodRemoteBaseDir(options.host, options.remoteHome)
      )
    )
  )
  if (rescue === 'failed') {
    const recovered = await putIncumbentBack(options, lock, transaction, incumbent)
    return {
      outcome: 'failed',
      code: 'tavrod_rollback_rescue_snapshot_failed',
      reason:
        'The current state could not be preserved in a rescue snapshot, so the data root was ' +
        `not replaced. ${recovered}`
    }
  }
  transaction = withTavrodRollbackRescue(transaction, rescue, now())
  await writeTavrodActivationTransaction(options, transaction)

  // Restore before launching: older builds must never load newer state.
  const restored = parseTavrodSnapshotRestore(
    await execTavrodStateMutationOr(
      options,
      restoreTavrodStateSnapshotCommand(
        options.host,
        options.userDataDir,
        tavrodSnapshotPath(options, snapshot.dirName),
        tavrodRemoteBaseDir(options.host, options.remoteHome)
      )
    )
  )
  if (restored !== 'restored') {
    const recovered = await putIncumbentBack(options, lock, transaction, incumbent)
    return {
      outcome: 'failed',
      code: 'tavrod_rollback_restore_failed',
      reason: `The pre-activation snapshot could not be restored (${restored}). ${recovered}`
    }
  }
  transaction = withTavrodRollbackPhase(transaction, 'rollback-state-restored', now())
  await writeTavrodActivationTransaction(options, transaction)

  const targetDir = tavrodSlotDir(options, safety.target)
  const { verdict, launchError } = await launchAndJudgeTavrodSlot(options, {
    remoteInstallDir: targetDir,
    fullVersion: safety.target,
    buildHash: options.targetBuildHash
  })
  if (verdict.decision === 'reject') {
    const reason =
      launchError === undefined
        ? verdict.reason
        : `It failed while starting: ${errorMessage(launchError)}`
    const recovered = await restoreAfterRejectedCandidate(options, lock, {
      launchedDir: targetDir,
      launchedVersion: safety.target,
      transactionStartedAt: transaction.startedAt,
      incumbent,
      restoreState: rescueVerdict(transaction),
      launchedFromState: rollbackStartingState(transaction)
    })
    return {
      outcome: 'failed',
      code: launchError === undefined ? verdict.code : 'tavrod_rollback_target_launch_failed',
      reason: await withTavrodLogTail(
        options,
        targetDir,
        `The rollback target ${safety.target} did not come up healthy: ${reason} ${recovered} ` +
          `Its stderr is at ${joinRemotePath(options.host, targetDir, TAVROD_LOG_FILENAME)}.`
      )
    }
  }

  // Until target readiness is proven, active must still identify the recoverable incumbent.
  transaction = withTavrodRollbackPhase(transaction, 'target-ready', now())
  await writeTavrodActivationTransaction(options, transaction)
  await writeTavrodActivationRecord(options, transaction.recordAfter)
  return {
    outcome: 'rolled-back',
    target: safety.target,
    discarded: safety.safety === 'lossy' ? safety.discards : [],
    verdict
  }
}

type RestoreState = Parameters<typeof putTransactionIncumbentBack>[2]['restoreState']

function rescueVerdict(transaction: TavrodRollbackTransaction): RestoreState {
  return transaction.rescue.state === 'pending' ? null : transaction.rescue
}

async function putIncumbentBack(
  options: TavrodRollbackOptions,
  lock: TavrodActivationLockControl,
  transaction: TavrodRollbackTransaction,
  incumbent: TavrodSlotIdentity
): Promise<string> {
  const failure = await putTransactionIncumbentBack(options, lock, {
    transactionStartedAt: transaction.startedAt,
    launchedVersion: null,
    incumbent,
    restoreState: rescueVerdict(transaction)
  })
  return failure ?? `tavrod ${incumbent.version} was restored and is serving again.`
}
