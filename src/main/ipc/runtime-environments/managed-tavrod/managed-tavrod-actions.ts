import {
  cancelManagedTavrodStop,
  forgetManagedTavrodEnvironment,
  forgetRedundantManagedTavrodEnvironment,
  stopManagedTavrodEnvironment
} from '../../../managed-server/lifecycle/tavrod-runtime-decommission'
import { getManagedTavrodRuntimeStatus } from '../../../managed-server/lifecycle/tavrod-runtime-status'
import { recoverManagedTavrodEnvironment } from '../../../managed-server/lifecycle/tavrod-managed-recovery'
import { rollbackManagedTavrodEnvironment } from '../../../managed-server/lifecycle/tavrod-managed-rollback'
import { updateManagedTavrodEnvironment } from '../../../managed-server/lifecycle/tavrod-runtime-maintenance'
import { getTavrodSshDeployment } from '../../../../shared/remote-runtime/host-catalog/runtime-environments'
import { resolveEnvironment } from '../../../../shared/remote-runtime/host-store/runtime-environment-store'
import type {
  TavrodManagedRestartResult,
  TavrodManagedStaleLockReclaimRequest,
  TavrodManagedStaleLockReclaimResult
} from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import { restartManagedTavrodEnvironment } from '../../../managed-server/lifecycle/tavrod-managed-launch-session'
import { forgetManagedTavrodAutomaticFailures } from '../../../managed-server/lifecycle/tavrod-managed-tunnel'
import { runManagedTavrodStaleLockReclaim } from '../../../managed-server/lifecycle/tavrod-managed-stale-lock-reclaim'
import { clearLaunchSessionNote } from './runtime-environment-managed-tunnel'
import { forgetLaunchSessionVerdict } from '../../ssh/ssh-host-launch-session-note'
import {
  liftUserHoldsForServerAction,
  resumeRuntimeEnvironmentStatus
} from '../../ssh/ssh-host-user-disconnect'
import { releaseUnlinkedHostTransport } from '../../ssh/ssh-session-teardown'
import type { ManagedServerActions } from '../../../runtime/hosts/management/managed-server-actions-registry'
import {
  retireRemovedRuntimeEnvironment,
  type RemovedServerStore
} from '../catalog/runtime-environment-removal-cleanup'

export type ManagedTavrodActionOptions = {
  getUserDataPath: () => string
  getActiveEnvironmentId: () => string | null | undefined
  invalidateTransport: (environmentId: string) => Promise<void> | void
  clearHostServerNotes: (sshTargetId: string, environmentId: string) => void
  clearHostServerStatus: (sshTargetId: string) => void
  store: RemovedServerStore
}

export function createManagedTavrodActions(
  options: ManagedTavrodActionOptions
): ManagedServerActions {
  const userDataPath = options.getUserDataPath
  const unlinkPolicy = {
    isActiveEnvironment: (environmentId: string) =>
      options.getActiveEnvironmentId() === environmentId,
    retireLocalState: (environmentId: string) =>
      retireRemovedRuntimeEnvironment(
        environmentId,
        options.invalidateTransport,
        options.store,
        userDataPath()
      ),
    releaseHostTransport: releaseUnlinkedHostTransport
  }
  return {
    status: (selector) => getManagedTavrodRuntimeStatus(userDataPath(), selector),
    update: (selector, force, pastLiveTerminals, endInProcessTerminals) =>
      asExplicitServerAction(userDataPath(), selector, async () => {
        const result = await updateManagedTavrodEnvironment(userDataPath(), {
          selector,
          force,
          ...(pastLiveTerminals ? { pastLiveTerminals } : {}),
          ...(endInProcessTerminals === true ? { endInProcessTerminals } : {})
        })
        if (result.outcome === 'updated') {
          await options.invalidateTransport(result.environment.id)
        }
        if (result.outcome !== 'deferred') {
          const targetId = getTavrodSshDeployment(result.environment)?.sshTargetId
          if (targetId) {
            options.clearHostServerNotes(targetId, result.environment.id)
          }
        }
        return result
      }),
    rollback: (selector) =>
      asExplicitServerAction(userDataPath(), selector, async () => {
        const result = await rollbackManagedTavrodEnvironment(userDataPath(), { selector })
        if (result.outcome === 'rolled-back') {
          await options.invalidateTransport(result.environment.id)
        }
        return result
      }),
    recover: (selector, acceptChangedState) =>
      asExplicitServerAction(userDataPath(), selector, async () => {
        const result = await recoverManagedTavrodEnvironment(userDataPath(), {
          selector,
          acceptChangedState: acceptChangedState === true
        })
        if (result.outcome === 'recovered' && result.activeVersion) {
          await options.invalidateTransport(result.environment.id)
        }
        return result
      }),
    stop: async (selector) => {
      const result = await stopManagedTavrodEnvironment(userDataPath(), { selector }, unlinkPolicy)
      if (result.outcome === 'unlinked') {
        options.clearHostServerStatus(result.sshTargetId)
      }
      return result
    },
    cancelStop: async (selector) => await cancelManagedTavrodStop(userDataPath(), { selector }),
    forget: async (selector) => {
      const result = await forgetManagedTavrodEnvironment(userDataPath(), { selector }, unlinkPolicy)
      if (result.outcome === 'forgotten') {
        options.clearHostServerStatus(result.sshTargetId)
      }
      return result
    },
    forgetRedundant: async (selector) => {
      const result = await forgetRedundantManagedTavrodEnvironment(
        userDataPath(),
        { selector },
        unlinkPolicy
      )
      if (result.outcome === 'forgotten') {
        options.clearHostServerStatus(result.sshTargetId)
      }
      return result
    }
  }
}

export async function restartManagedTavrod(
  options: ManagedTavrodActionOptions,
  selector: string
): Promise<TavrodManagedRestartResult> {
  return asExplicitServerAction(options.getUserDataPath(), selector, async () => {
    const result = await restartManagedTavrodEnvironment(options.getUserDataPath(), selector)
    if (result.outcome === 'restarted') {
      await reconnectRestartedManagedTavrod(options, result.environmentId)
    }
    return result
  })
}

export async function reclaimManagedTavrodStaleLock(
  options: ManagedTavrodActionOptions,
  selector: string,
  request: TavrodManagedStaleLockReclaimRequest
): Promise<TavrodManagedStaleLockReclaimResult> {
  const result = await runManagedTavrodStaleLockReclaim(options.getUserDataPath(), selector, request)
  // Reconnect also replaces stale-lock feedback when no process had started.
  if (result.status === 'reclaimed') {
    await reconnectRestartedManagedTavrod(options, result.environmentId)
  }
  return result
}

async function reconnectRestartedManagedTavrod(
  options: ManagedTavrodActionOptions,
  environmentId: string
): Promise<void> {
  await options.invalidateTransport(environmentId)
  const environment = await resolveEnvironment(options.getUserDataPath(), environmentId)
  const targetId = getTavrodSshDeployment(environment)?.sshTargetId
  if (targetId) {
    options.clearHostServerNotes(targetId, environmentId)
    forgetLaunchSessionVerdict(targetId)
    clearLaunchSessionNote(targetId, environmentId)
  }
}

/** A user's Update, Rollback, Recover or Restart is a Connect: it re-arms automatic starts and lifts a Disconnect. */
async function asExplicitServerAction<T>(
  userDataPath: string,
  selector: string,
  action: () => Promise<T>
): Promise<T> {
  let lifted: string[] = []
  try {
    const environment = await resolveEnvironment(userDataPath, selector)
    forgetManagedTavrodAutomaticFailures(userDataPath, environment.id)
    lifted = await liftUserHoldsForServerAction(environment)
  } catch {
    // An unknown selector fails in the action itself with its own error.
  }
  try {
    // `action` includes its transport invalidation, so resumed status never probes the old transport.
    return await action()
  } finally {
    await resumeLiftedStatus(lifted)
  }
}

async function resumeLiftedStatus(environmentIds: readonly string[]): Promise<void> {
  try {
    await resumeRuntimeEnvironmentStatus(environmentIds)
  } catch (error) {
    // A server removed during the action has no status to resume; keep the action's own result.
    console.warn('[managed-tavrod] Could not resume status after an explicit action:', error)
  }
}
