/** Restore changed state only after proven slot exit and operator consent: a launched RPC server may have created terminals the stopped host cannot census, making the snapshot stale. Use the same rule for failure and crash recovery. */
import { execTavrodStateMutation } from '../host-state/tavrod-state-mutation-exec'
import { tavrodRemoteBaseDir } from '../install/tavrod-remote-windows-node'
import type { ServeReadiness } from '../../server/serve-readiness'
import { RELAY_REMOTE_DIR } from '../install/remote-install-root'
import { TAVROD_STATE_SNAPSHOT_DIR } from './tavrod-activation-record'
import type { TavrodSnapshotVerdict } from './tavrod-activation-transaction'
import {
  clearTavrodStateSnapshotMembersCommand,
  compareTavrodStateSnapshotCommand,
  tavrodSnapshotIsUnchanged,
  parseTavrodSnapshotRestore,
  restoreTavrodStateSnapshotCommand
} from '../host-state/tavrod-state-snapshot'
import { execTavrodRemote } from '../install/tavrod-remote-runtime-control'
import {
  ensureTavrodSlotServing,
  launchTavrodSlot,
  quiesceInterruptedTavrodSlot,
  type TavrodSlotIdentity,
  type TavrodSlotOptions
} from './tavrod-recovery-slot'
import { joinRemotePath } from '../../ssh/remote-host/ssh-remote-platform'
import { TAVROD_RECOVERY_CHANGED_STATE_CODE } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'

export type TavrodIncumbentRecoveryOptions = TavrodSlotOptions & {
  /** The operator accepted restoring the snapshot over state a launched build changed. */
  acceptChangedState?: boolean
}

type TavrodIncumbentRecovery =
  | { outcome: 'restored'; readiness: ServeReadiness | null }
  | { outcome: 'refused'; verdict: 'live' | 'unverifiable'; code: string; reason: string }

export function tavrodSnapshotPath(options: TavrodSlotOptions, dirName: string): string {
  return joinRemotePath(
    options.host,
    options.remoteHome,
    RELAY_REMOTE_DIR,
    TAVROD_STATE_SNAPSHOT_DIR,
    dirName
  )
}

/** Unverifiable steps throw so the caller retains the fence. */
export async function recoverTavrodIncumbent(
  options: TavrodIncumbentRecoveryOptions,
  input: {
    transactionStartedAt: string
    launchedVersion: string | null
    incumbent: TavrodSlotIdentity | null
    restoreState: TavrodSnapshotVerdict | null
    /** Rollback may restore a different snapshot from the launched slot's starting state. */
    launchedFromState?: TavrodSnapshotVerdict | null
    /** This run itself proved both slots exited, so no fresh liveness probe is needed. */
    slotsProvenExited?: boolean
  }
): Promise<TavrodIncumbentRecovery> {
  const quiescence =
    input.slotsProvenExited || !input.restoreState
      ? 'exited'
      : await quiesceInterruptedTavrodSlot(options, input.launchedVersion, input.incumbent)
  // With no incumbent there is no older reader to protect; the record names nothing to serve.
  if (quiescence === 'exited' && input.restoreState && input.incumbent) {
    const decision = input.launchedVersion
      ? await decideChangedStateRestore(options, input.launchedFromState ?? input.restoreState)
      : 'restore'
    if (decision !== 'restore' && decision !== 'unchanged') {
      return decision
    }
    // A launched slot that left its starting state untouched still sits on a root to replace.
    if (decision === 'restore' || input.launchedFromState) {
      await restoreState(options, input.restoreState)
    }
  }
  if (!input.incumbent) {
    return { outcome: 'restored', readiness: null }
  }
  return {
    outcome: 'restored',
    readiness: input.slotsProvenExited
      ? await launchTavrodSlot(options, input.incumbent)
      : await ensureTavrodSlotServing(options, input.incumbent)
  }
}

async function decideChangedStateRestore(
  options: TavrodIncumbentRecoveryOptions,
  state: TavrodSnapshotVerdict
): Promise<'unchanged' | 'restore' | Extract<TavrodIncumbentRecovery, { outcome: 'refused' }>> {
  if (state.state === 'captured') {
    const snapshotDir = tavrodSnapshotPath(options, state.dirName)
    // A lost read-only comparison can conservatively mean changed.
    const comparison = await execTavrodRemote(
      options,
      compareTavrodStateSnapshotCommand(
        options.host,
        options.userDataDir,
        snapshotDir,
        tavrodRemoteBaseDir(options.host, options.remoteHome)
      )
    ).catch(() => '')
    if (tavrodSnapshotIsUnchanged(comparison)) {
      return 'unchanged'
    }
  }
  if (options.acceptChangedState) {
    return 'restore'
  }
  const retained =
    state.state === 'captured' ? ` at ${tavrodSnapshotPath(options, state.dirName)}` : ''
  return {
    outcome: 'refused',
    verdict: 'unverifiable',
    code: TAVROD_RECOVERY_CHANGED_STATE_CODE,
    reason:
      'The launched build is stopped, but it changed profile state (or the change could not be ' +
      'checked), so the previous build was not restarted against it and this host serves ' +
      'nothing. Recover to restore the prelaunch snapshot' +
      `${retained} and restart the previous build; terminals the launched build started keep ` +
      'running but drop out of the restored state.'
  }
}

async function restoreState(options: TavrodSlotOptions, state: TavrodSnapshotVerdict): Promise<void> {
  if (state.state === 'pending') {
    throw new Error('The interrupted transaction has no durable snapshot verdict.')
  }
  const command =
    state.state === 'captured'
      ? restoreTavrodStateSnapshotCommand(
          options.host,
          options.userDataDir,
          tavrodSnapshotPath(options, state.dirName),
          tavrodRemoteBaseDir(options.host, options.remoteHome)
        )
      : clearTavrodStateSnapshotMembersCommand(
          options.host,
          options.userDataDir,
          tavrodRemoteBaseDir(options.host, options.remoteHome)
        )
  const restored = parseTavrodSnapshotRestore(await execTavrodStateMutation(options, command))
  if (restored !== 'restored') {
    throw new Error(`The prelaunch state could not be restored (${restored}).`)
  }
}
