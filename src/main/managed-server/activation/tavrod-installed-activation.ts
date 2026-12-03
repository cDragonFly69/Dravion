/** Journal durably before mutation so interrupted deploys can finish or recover. Release the fence only once the host is provably settled on one slot. */
import { tavrodRemoteBaseDir } from '../install/tavrod-remote-windows-node'
import { randomUUID } from 'node:crypto'
import type { TavrodDeployOptions, TavrodDeployResult } from '../install/tavrod-remote-deploy'
import { isUnconfirmedSshCommandTermination } from '../../ssh/remote-exec/remote-exec-command'
import { withActivatedVersion, type TavrodStateSnapshot } from './tavrod-activation-record'
import {
  readTavrodActivationRecord,
  writeTavrodActivationRecord
} from './tavrod-activation-record-store'
import { launchAndJudgeTavrodSlot } from './tavrod-candidate-launch-verdict'
import { recountLostInProcessCount } from './tavrod-update-plan'
import {
  asksCandidateForLiveDaemons,
  censusForLockedRecord,
  countedLockedRecord,
  tavrodUpdatePlanner,
  type TavrodUpdatePlan
} from './tavrod-activation-census'
import { runFencedStop } from './tavrod-fenced-stop'
import { TAVROD_LOG_FILENAME } from '../install/tavrod-remote-host-support'
import { tavrodSnapshotFailureReason } from '../host-state/tavrod-state-snapshot-space'
import {
  TAVROD_SNAPSHOT_SPACE_INSUFFICIENT_CODE,
  tavrodSnapshotRoomRefusal,
  tavrodSnapshotsRoot
} from '../host-state/tavrod-snapshot-room'
import {
  captureTavrodStateSnapshotCommand,
  tavrodSnapshotDirName,
  parseTavrodSnapshotCapture
} from '../host-state/tavrod-state-snapshot'
import { joinRemotePath } from '../../ssh/remote-host/ssh-remote-platform'
import { computeLocalTavrodBuildHash } from '../install/tavrod-local-build-hash'
import { preflightTavrodCandidate } from './tavrod-candidate-preflight'
import type { TavrodActivationLockControl } from './tavrod-activation-lock'
import type { TavrodActivateTransaction } from './tavrod-activation-transaction'
import {
  createTavrodActivationTransaction,
  withTavrodActivationCandidateReady,
  withTavrodActivationIncumbentStopped,
  withTavrodActivationSnapshot
} from './tavrod-activation-transaction-transitions'
import { writeTavrodActivationTransaction } from './tavrod-activation-transaction-store'
import { execTavrodRemoteOr, withoutAbortSignal } from '../install/tavrod-remote-runtime-control'
import { execTavrodStateMutationOr } from '../host-state/tavrod-state-mutation-exec'
import {
  initialTavrodActivationAdmissionCommand,
  parseInitialTavrodActivationAdmission
} from './tavrod-initial-activation-admission'
import {
  tavrodSlotDir,
  resolveTavrodSlotIdentity,
  type TavrodSlotIdentity
} from './tavrod-recovery-slot'
import { tavrodSnapshotPath } from './tavrod-incumbent-recovery'
import {
  restartAfterSnapshotFailure,
  restoreAfterRejectedCandidate,
  stopTransactionIncumbent
} from './tavrod-transaction-incumbent'
import { withTavrodLogTail } from '../install/tavrod-remote-log-tail'
import { tavrodCandidateLaunchFailureCode } from '../../tavrod/diagnostics/tavrod-host-unavailable'
import { errorMessage } from '../../../shared/errors/error-message'

type Outcome = Extract<TavrodDeployResult, { outcome: 'installed-not-activated' }>

export const TAVROD_ACTIVATION_POLICY_REFUSED_CODE = 'tavrod_activation_policy_refused'

export async function activateInstalledTavrod(
  options: TavrodDeployOptions & { localTavrodDir: string },
  fullVersion: string,
  remoteDir: string,
  lock: TavrodActivationLockControl
): Promise<TavrodDeployResult> {
  const now = options.now ?? ((): Date => new Date())
  const notActivated = (
    code: string,
    reason: string,
    extra: { startCheckFailed?: true; forceable?: true } = {}
  ): Outcome => ({ outcome: 'installed-not-activated', fullVersion, code, reason, ...extra })
  const deferred = (defer: Extract<TavrodUpdatePlan, { action: 'defer' }>): Outcome =>
    notActivated(defer.code, defer.reason, defer.forceable ? { forceable: true } : {})
  const record = await readTavrodActivationRecord(options)
  const planFor = tavrodUpdatePlanner(record, fullVersion, options.force)
  const census = censusForLockedRecord(options, record)
  let plan = planFor(census)
  if (plan.action === 'noop') {
    return { outcome: 'already-active', fullVersion }
  }
  const refusal = options.admitRecord?.(record, fullVersion)
  if (refusal) {
    return notActivated(TAVROD_ACTIVATION_POLICY_REFUSED_CODE, refusal)
  }
  const asksCandidate = asksCandidateForLiveDaemons(census, options.force)
  if (
    plan.action === 'defer' &&
    !(asksCandidate && plan.code === 'tavrod_update_daemon_protocol_unverifiable')
  ) {
    return deferred(plan)
  }
  const preflight = await preflightTavrodCandidate(
    { ...options, remoteInstallDir: remoteDir, fullVersion },
    asksCandidate
  )
  if ('failure' in preflight) {
    return notActivated(preflight.code, preflight.failure, { startCheckFailed: true })
  }
  const { hostDaemonProtocols } = preflight
  plan = planFor(census, hostDaemonProtocols)
  if (plan.action === 'defer') {
    return deferred(plan)
  }

  let incumbent: TavrodSlotIdentity | null = null
  if (record.active) {
    try {
      incumbent = await resolveTavrodSlotIdentity(options, record.active)
    } catch (error) {
      if (isUnconfirmedSshCommandTermination(error)) {
        throw error
      }
      return notActivated(
        'tavrod_incumbent_identity_unverifiable',
        `The active tavrod ${record.active} build identity could not be verified before ` +
          `stopping it: ${errorMessage(error)} Nothing was stopped.`
      )
    }
  } else {
    const admission = parseInitialTavrodActivationAdmission(
      await execTavrodRemoteOr(
        options,
        initialTavrodActivationAdmissionCommand(
          options.host,
          options.userDataDir,
          remoteDir,
          options.nodePath
        )
      )
    )
    if (admission.decision === 'defer') {
      return notActivated(admission.code, admission.reason)
    }
  }

  // Scan snapshot room before recount so slow scans cannot outdate stop admission.
  const roomless = await tavrodSnapshotRoomRefusal(options, record, fullVersion)
  if (roomless) {
    return notActivated(TAVROD_SNAPSHOT_SPACE_INSUFFICIENT_CODE, roomless)
  }

  const startedAt = now()
  let transaction: TavrodActivateTransaction = createTavrodActivationTransaction({
    transactionId: randomUUID(),
    candidateVersion: fullVersion,
    appVersion: options.appVersion,
    recordBefore: record,
    snapshotDirName: tavrodSnapshotDirName(fullVersion, startedAt.getTime()),
    now: startedAt
  })
  const beginMutating = (): void => {
    lock.retainOnError()
    // After mutation starts, cancellation would strand a stopped host; finish or roll back.
    options = withoutAbortSignal(options)
  }
  if (incumbent) {
    // Recount immediately before stop; the initial census may predate a long upload.
    const fenced = await runFencedStop({
      recountCensus: () =>
        countedLockedRecord(options, record)
          ? options.recountCensus()
          : Promise.reject(new Error('not the incumbent this update counted')),
      releaseIncumbentAdmission: options.releaseIncumbentAdmission,
      now: () => now().getTime(),
      refuse: (recounted) => {
        const plan =
          recountLostInProcessCount(census, recounted) ?? planFor(recounted, hostDaemonProtocols)
        return plan.action === 'defer' ? deferred(plan) : null
      },
      prepare: () => writeTavrodActivationTransaction(options, transaction),
      stale: () =>
        notActivated(
          'tavrod_update_terminal_census_unavailable',
          'The terminal count went stale before the current server could be stopped, so nothing ' +
            'was stopped. Tavro will try the update again.'
        ),
      stop: () => {
        beginMutating()
        return stopTransactionIncumbent(options, incumbent, lock)
      },
      stopMayHaveBeenSent: (unstopped) => unstopped === null || unstopped.stopMayBeUnderway
    })
    if ('refused' in fenced) {
      return fenced.refused
    }
    if (fenced.stopped) {
      return notActivated(
        'tavrod_outgoing_stop_incomplete',
        `${fenced.stopped.reason} No snapshot was taken and the candidate was not started. Tavro ` +
          'requires matching runtime readiness before signaling an incumbent and confirmed exit ' +
          'before snapshotting.'
      )
    }
  } else {
    await writeTavrodActivationTransaction(options, transaction)
    beginMutating()
  }
  transaction = withTavrodActivationIncumbentStopped(transaction, now())
  await writeTavrodActivationTransaction(options, transaction)

  // Wait for confirmed exit before snapshotting; a live SQLite WAL is not a backup boundary.
  const snapshotDir = tavrodSnapshotPath(options, transaction.snapshot.dirName)
  const captureOutput = await execTavrodStateMutationOr(
    options,
    captureTavrodStateSnapshotCommand(
      options.host,
      options.userDataDir,
      snapshotDir,
      tavrodRemoteBaseDir(options.host, options.remoteHome),
      {
        snapshotsRoot: tavrodSnapshotsRoot(options),
        keep: [transaction.snapshot.dirName, ...(record.snapshot ? [record.snapshot.dirName] : [])]
      }
    ),
    'FAILED'
  )
  const capture = parseTavrodSnapshotCapture(captureOutput)
  if (capture === 'failed') {
    const reason = tavrodSnapshotFailureReason(captureOutput)
    const restarted = incumbent
      ? ` The incumbent was stopped before snapshotting; ${await restartAfterSnapshotFailure(options, incumbent, lock)}`
      : ''
    throw new Error(
      `Could not snapshot ${options.userDataDir} before activating ${fullVersion}` +
        `${reason ? `: ${reason}` : ''}. Tavro's persisted state carries no schema version, so ` +
        'without a snapshot a rollback has no way back. Refusing to activate. Fix what stops ' +
        `the copy (often a full disk or quota on ${tavrodRemoteBaseDir(options.host, options.remoteHome)}), ` +
        `then reconnect.${restarted}`
    )
  }
  const snapshot: TavrodStateSnapshot | null =
    capture === 'captured'
      ? {
          dirName: transaction.snapshot.dirName,
          takenBeforeVersion: fullVersion,
          readableByVersion: record.active,
          takenAt: startedAt.toISOString()
        }
      : null
  transaction = withTavrodActivationSnapshot(transaction, capture, now())
  await writeTavrodActivationTransaction(options, transaction)

  const { verdict, launchError } = await launchAndJudgeTavrodSlot(options, {
    remoteInstallDir: remoteDir,
    fullVersion,
    buildHash: computeLocalTavrodBuildHash(options.localTavrodDir)
  })
  if (verdict.decision === 'reject') {
    const [code, reason] =
      launchError === undefined
        ? [verdict.code, verdict.reason]
        : [
            tavrodCandidateLaunchFailureCode(launchError),
            `The candidate failed while starting: ${errorMessage(launchError)}`
          ]
    const restored = await restoreAfterRejectedCandidate(options, lock, {
      launchedDir: tavrodSlotDir(options, transaction.candidateVersion),
      launchedVersion: transaction.candidateVersion,
      transactionStartedAt: transaction.startedAt,
      incumbent,
      restoreState: transaction.snapshot
    })
    const located =
      `${reason} Candidate stderr is at ` +
      `${joinRemotePath(options.host, remoteDir, TAVROD_LOG_FILENAME)}. ${restored}`
    return notActivated(code, await withTavrodLogTail(options, remoteDir, located), {
      startCheckFailed: true
    })
  }

  const recordAfter = withActivatedVersion(record, fullVersion, snapshot, now(), options.appVersion)
  transaction = withTavrodActivationCandidateReady(transaction, recordAfter, now())
  await writeTavrodActivationTransaction(options, transaction)
  await writeTavrodActivationRecord(options, recordAfter)
  return { outcome: 'installed-and-activated', fullVersion, verdict }
}
