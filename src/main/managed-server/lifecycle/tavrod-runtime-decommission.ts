// Keep claims, tunnels and registration until the host proves server exit.
import type {
  TavrodManagedCancelStopResult,
  TavrodManagedForgetResult,
  TavrodManagedStopResult
} from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import type { TavrodDaemonRetirementVerdict } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-stop-request'
import { removeManagedTavrodEnvironment } from '../../../shared/remote-runtime/host-store/runtime-environment-managed-tavrod-store'
import { listEnvironments } from '../../../shared/remote-runtime/host-store/runtime-environment-store'
import { findManagedSshTwin } from '../../../shared/remote-runtime/host-catalog/runtime-environment-host-key-match'
import type {
  KnownRuntimeEnvironment,
  TavrodSshDeploymentLink
} from '../../../shared/remote-runtime/host-catalog/runtime-environments'
import { recoverInterruptedTavrodActivation } from '../activation/tavrod-activation-recovery'
import { withStaleTavrodActivationRecoveryLock } from '../activation/tavrod-activation-lock'
import { readTavrodActivationTransaction } from '../activation/tavrod-activation-transaction-store'
import { reconcileTavrodDecommission } from './tavrod-decommission-recovery'
import { cancelRemoteTavrodManagedStop } from './tavrod-managed-remote-stop'
import {
  managedTavrodSlot,
  requireManagedTavrodInfrastructure,
  resolveLinkedTavrodContext
} from './tavrod-managed-runtime-context'
import { closeTavrodManagedTunnel, ensureTavrodManagedTunnel } from './tavrod-managed-tunnel'
import { clearManagedTavrodUpdateDeferral } from './tavrod-managed-update-deferrals'
import { removeTavrodMigrationJournalsForDestination } from '../../persistence/migrating-tavrod-catalog/cutover-journals/tavrod-migration-cutover-journal'
import { decommissionRemoteTavrod } from '../install/tavrod-remote-decommission'
import { withManagedTavrodLifecycle } from './tavrod-managed-lifecycle'
import { collectManagedTerminalCensus } from './tavrod-terminal-census-client'
import { RemoteInstallLockBusyError } from '../install/remote-install-lock'

type ManagedTavrodStopPolicy = {
  isActiveEnvironment: (environmentId: string) => boolean
  retireLocalState: (environmentId: string) => Promise<void> | void
  /** Runs inside the host's lifecycle, so a Connect queued behind the unlink still wins. */
  releaseHostTransport: (sshTargetId: string) => Promise<void>
}

type Refusal = Extract<TavrodManagedStopResult, { outcome: 'refused' }>
type Stopped = { version: string | null; retirement: TavrodDaemonRetirementVerdict | null }

function refuse(verdict: Refusal['verdict'], code: string, reason: string): Refusal {
  return { outcome: 'refused', verdict, code, reason }
}

export async function stopManagedTavrodEnvironment(
  userDataPath: string,
  args: { selector: string; signal?: AbortSignal },
  policy: ManagedTavrodStopPolicy
): Promise<TavrodManagedStopResult> {
  return await withManagedTavrodLifecycle(userDataPath, args.selector, async (managed) => {
    const { environment, deployment } = managed
    if (policy.isActiveEnvironment(environment.id)) {
      return refuse(
        'live',
        'tavrod_stop_active_environment',
        'This server is the default host for new projects. Choose another one under New projects open on before stopping it.'
      )
    }
    const stopped = await stopRemote(userDataPath, environment, deployment, args.signal)
    if ('outcome' in stopped) {
      return stopped
    }
    await unlinkEnvironmentLocally(userDataPath, environment, deployment, policy)
    return {
      outcome: 'unlinked',
      verdict: 'exited',
      environmentId: environment.id,
      sshTargetId: deployment.sshTargetId,
      stoppedVersion: stopped.version,
      retirement: stopped.retirement
    }
  })
}

/** Forget local state without assuming host exit; later connects may relink a still-running server. */
export async function forgetManagedTavrodEnvironment(
  userDataPath: string,
  args: { selector: string },
  policy: ManagedTavrodStopPolicy
): Promise<TavrodManagedForgetResult> {
  return await withManagedTavrodLifecycle(userDataPath, args.selector, (managed) =>
    forgetLinkedEnvironment(userDataPath, managed, policy)
  )
}

/** Forget one of two saved entries for one managed server; the other keeps managing it, so the host is not contacted. */
export async function forgetRedundantManagedTavrodEnvironment(
  userDataPath: string,
  args: { selector: string },
  policy: ManagedTavrodStopPolicy
): Promise<TavrodManagedForgetResult> {
  return await withManagedTavrodLifecycle(userDataPath, args.selector, async (managed) => {
    // Checked in the queue and unlinked in the same tick, so two Removes cannot each count the other as the twin.
    if (!findManagedSshTwin(await listEnvironments(userDataPath), managed.environment)) {
      return refuse(
        'live',
        'tavrod_forget_no_managed_twin',
        'No other saved entry manages this server anymore, so removing this one would leave it unmanaged. Stop it instead.'
      )
    }
    return forgetLinkedEnvironment(userDataPath, managed, policy)
  })
}

async function forgetLinkedEnvironment(
  userDataPath: string,
  {
    environment,
    deployment
  }: { environment: KnownRuntimeEnvironment; deployment: TavrodSshDeploymentLink },
  policy: ManagedTavrodStopPolicy
): Promise<TavrodManagedForgetResult> {
  if (policy.isActiveEnvironment(environment.id)) {
    return refuse(
      'live',
      'tavrod_forget_active_environment',
      'This server is the default host for new projects. Choose another one under New projects open on before forgetting it.'
    )
  }
  await unlinkEnvironmentLocally(userDataPath, environment, deployment, policy)
  return {
    outcome: 'forgotten',
    verdict: 'unverifiable',
    environmentId: environment.id,
    sshTargetId: deployment.sshTargetId
  }
}

async function stopRemote(
  userDataPath: string,
  environment: KnownRuntimeEnvironment,
  deployment: TavrodSshDeploymentLink,
  signal?: AbortSignal,
  retried = false
): Promise<Stopped | Refusal> {
  const context = await resolveLinkedTavrodContext(environment, deployment, signal)
  const slot = managedTavrodSlot(context, deployment.remotePort, signal)
  const transaction = await readTavrodActivationTransaction(slot)
  if (transaction?.operation === 'decommission') {
    // Resume the exact interrupted stop from its journal.
    const recovered = await recoverInterruptedTavrodActivation(slot)
    if (recovered.outcome === 'recovered' && recovered.activeVersion === null) {
      return { version: transaction.activeVersion, retirement: null }
    }
    if (recovered.outcome === 'refused') {
      return refuse(recovered.verdict, recovered.code, recovered.reason)
    }
    if (recovered.outcome === 'pending') {
      return refuse('unverifiable', recovered.code, recovered.reason)
    }
    // Another run may settle recovery first; restart from its resulting record.
    if (recovered.outcome === 'none') {
      return retried
        ? refuse(
            'unverifiable',
            'tavrod_stop_journal_changed',
            'Another run on this server changed its stop while this one waited. Refresh and retry.'
          )
        : stopRemote(userDataPath, environment, deployment, signal, true)
    }
    return refuse(
      'live',
      'tavrod_stop_withdrawn',
      'The interrupted stop was withdrawn and the server keeps serving. Stop it again.'
    )
  }
  if (transaction) {
    return refuse(
      'unverifiable',
      'tavrod_activation_recovery_required',
      'An earlier update on this server was interrupted. Recover it before stopping.'
    )
  }
  const record = context.activationRecord
  if (!record.active) {
    return { version: null, retirement: null }
  }
  const census = await collectManagedTerminalCensus(userDataPath, environment, record)
  const result = await decommissionRemoteTavrod({ ...slot, record, census })
  if (result.outcome === 'refused') {
    return refuse(result.verdict, result.code, result.reason)
  }
  return { version: result.version, retirement: result.retirement }
}

async function unlinkEnvironmentLocally(
  userDataPath: string,
  environment: KnownRuntimeEnvironment,
  deployment: TavrodSshDeploymentLink,
  policy: ManagedTavrodStopPolicy
): Promise<void> {
  // Remove registration before releasing claims so crashes leave a resumable hidden target.
  await removeManagedTavrodEnvironment(userDataPath, environment.id)
  await policy.retireLocalState(environment.id)
  await closeTavrodManagedTunnel(environment.id)
  const { claims } = requireManagedTavrodInfrastructure()
  claims.releaseForUserRemoval(deployment.sshTargetId, environment.id)
  clearManagedTavrodUpdateDeferral(environment.id)
  await claims.flush()
  // Clear journals after the fence; stale leftovers are recoverable on later conversion.
  removeTavrodMigrationJournalsForDestination(userDataPath, deployment.sshTargetId, environment.id)
  // No server serves the host now, and an unserved host never stays connected.
  await policy.releaseHostTransport(deployment.sshTargetId)
}

export async function cancelManagedTavrodStop(
  userDataPath: string,
  args: { selector: string; signal?: AbortSignal }
): Promise<TavrodManagedCancelStopResult> {
  return await withManagedTavrodLifecycle(userDataPath, args.selector, async (managed) => {
    const { environment, deployment } = managed
    const context = await resolveLinkedTavrodContext(environment, deployment, args.signal)
    const slot = managedTavrodSlot(context, deployment.remotePort, args.signal)
    let result: TavrodManagedCancelStopResult
    try {
      result = await withStaleTavrodActivationRecoveryLock(slot, async (lock) => {
        const transaction = await readTavrodActivationTransaction(slot)
        if (transaction?.operation !== 'decommission') {
          if (transaction) {
            lock.retain()
          }
          return { outcome: 'none' }
        }
        if (transaction.phase === 'process-exited') {
          lock.retain()
          return { outcome: 'already-stopped' }
        }
        if (transaction.request) {
          const cancellation = await cancelRemoteTavrodManagedStop(slot, transaction.request)
          if (cancellation.outcome !== 'canceled') {
            lock.retain()
            return {
              outcome: 'refused',
              verdict: 'live',
              code: 'tavrod_stop_already_dispatched',
              reason: 'tavrod already acted on the stop and is shutting down; it cannot be canceled.'
            }
          }
        }
        const kept = await reconcileTavrodDecommission(slot, {
          action: 'keep-serving',
          version: transaction.activeVersion
        })
        if (kept.outcome !== 'recovered' || !kept.activeVersion) {
          lock.retain()
          return {
            outcome: 'refused',
            verdict: 'unverifiable',
            code: 'tavrod_stop_cancel_unverifiable',
            reason: 'The stop was withdrawn but the server could not be shown to be serving.'
          }
        }
        return { outcome: 'canceled', activeVersion: kept.activeVersion }
      })
    } catch (error) {
      if (error instanceof RemoteInstallLockBusyError) {
        return {
          outcome: 'refused',
          verdict: 'unverifiable',
          code: 'tavrod_stop_still_running',
          reason: 'A stop on this server may still be running. Retry after it settles.'
        }
      }
      throw error
    }
    if (result.outcome === 'canceled') {
      await ensureTavrodManagedTunnel(userDataPath, environment.id)
    }
    return result
  })
}
