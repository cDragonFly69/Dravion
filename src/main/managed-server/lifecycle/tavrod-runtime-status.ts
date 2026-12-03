import type { TavrodManagedRuntimeStatus } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import { runTargetLifecycle } from '../../ipc/ssh/ssh-target-lifecycle-queue'
import type { TavrodActivationTransaction } from '../activation/tavrod-activation-transaction'
import { readTavrodActivationTransaction } from '../activation/tavrod-activation-transaction-store'
import {
  requireManagedTavrodEnvironment,
  resolveLinkedTavrodContext
} from './tavrod-managed-runtime-context'
import { currentManagedTavrodUpdateDeferral } from './tavrod-managed-update-deferrals'
import { findIncompleteManagedTavrodMigration } from './tavrod-managed-migration-status'
import { collectManagedTerminalCensus } from './tavrod-terminal-census-client'
import { getAppEnvironment } from '../../../shared/app-lifecycle/app-environment'
import { bundledManagedTavrodVersion } from './tavrod-managed-auto-update'
import { availableManagedTavrodUpdate } from './tavrod-managed-update-decision'

/** Read host records without repairing them. */
export async function getManagedTavrodRuntimeStatus(
  userDataPath: string,
  selector: string,
  signal?: AbortSignal
): Promise<TavrodManagedRuntimeStatus> {
  const { environment, deployment } = await requireManagedTavrodEnvironment(userDataPath, selector)
  const { status, record, serverTarget } = await runTargetLifecycle(
    deployment.sshTargetId,
    async () => {
      const context = await resolveLinkedTavrodContext(environment, deployment, signal)
      const record = context.activationRecord
      const transaction = await readTavrodActivationTransaction({
        conn: context.connection,
        host: context.host,
        remoteHome: context.remoteHome,
        signal
      })
      const status: TavrodManagedRuntimeStatus = {
        environmentId: environment.id,
        sshTargetId: context.target.id,
        activeVersion: record.active,
        activeAppVersion: record.active ? (record.activeAppVersion ?? null) : null,
        previousVersion: record.previous,
        activatedAt: record.activatedAt,
        rollbackAvailable: Boolean(record.previous && record.snapshot),
        recovery: transaction ? managedRecoveryStatus(transaction) : null,
        terminals: await collectManagedTerminalCensus(userDataPath, environment, record),
        migration: migrationStatus(userDataPath, environment.id),
        deferredUpdate: currentManagedTavrodUpdateDeferral(environment.id, record)
      }
      return { status, record, serverTarget: context.serverTarget }
    }
  )
  // Outside the host queue: hashing the local template must not hold up host actions.
  // A local template fault hides only the offer, never the host's status.
  const candidateVersion = await bundledManagedTavrodVersion(serverTarget).catch(() => null)
  return {
    ...status,
    availableUpdate: availableManagedTavrodUpdate({
      record,
      candidateVersion,
      appVersion: getAppEnvironment().getVersion(),
      deferredCandidateVersion: status.deferredUpdate?.candidateVersion ?? null
    })
  }
}

function managedRecoveryStatus(
  transaction: TavrodActivationTransaction
): NonNullable<TavrodManagedRuntimeStatus['recovery']> {
  switch (transaction.operation) {
    case 'activate':
      return {
        operation: transaction.operation,
        phase: transaction.phase,
        version: transaction.candidateVersion,
        startedAt: transaction.startedAt
      }
    case 'rollback':
      return {
        operation: transaction.operation,
        phase: transaction.phase,
        version: transaction.targetVersion,
        startedAt: transaction.startedAt
      }
    case 'decommission':
      return {
        operation: transaction.operation,
        phase: transaction.phase,
        version: transaction.activeVersion,
        startedAt: transaction.startedAt
      }
  }
}

function migrationStatus(
  userDataPath: string,
  environmentId: string
): TavrodManagedRuntimeStatus['migration'] {
  const migration = findIncompleteManagedTavrodMigration(userDataPath, environmentId)
  return migration
    ? { migrationId: migration.migrationId, phase: migration.phase, startedAt: migration.startedAt }
    : null
}
