import {
  redactRuntimeEnvironment,
  type KnownRuntimeEnvironment
} from '../../../shared/remote-runtime/host-catalog/runtime-environments'

import type { TavrodManagedRollbackResult } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import { probeActiveTavrodReadiness } from '../activation/tavrod-active-readiness'
import { CURRENT_TAVROD_DAEMON_PROTOCOL } from '../activation/tavrod-daemon-protocol-crossing'
import {
  managedTavrodInstallDir,
  managedTavrodSlot,
  resolveLinkedTavrodContext
} from './tavrod-managed-runtime-context'

import { readRemoteTavrodBuildHash } from '../install/tavrod-remote-build-hash'
import { rollbackTavrod } from '../install/tavrod-remote-rollback'
import { collectManagedTerminalCensus } from './tavrod-terminal-census-client'
import { updateTerminalCounts } from '../activation/tavrod-fenced-stop'
import { findIncompleteManagedTavrodMigration } from './tavrod-managed-migration-status'
import { latestTavrodMigrationInto } from '../../persistence/migrating-tavrod-catalog/cutover-journals/tavrod-migration-rollback-mark'
import { refreshMaintainedTavrodPairing } from './tavrod-maintenance-pairing-refresh'

import {
  type LifecycleArgs,
  withManagedTavrodLifecycle,
  followLaunchedServerPort
} from './tavrod-managed-lifecycle'

export async function rollbackManagedTavrodEnvironment(
  userDataPath: string,
  args: LifecycleArgs
): Promise<TavrodManagedRollbackResult> {
  return await withManagedTavrodLifecycle(
    userDataPath,
    args.selector,
    async ({ environment, deployment }) => {
      const context = await resolveLinkedTavrodContext(environment, deployment, args.signal)
      const record = context.activationRecord
      const target = record.previous
      if (!target) {
        return {
          outcome: 'refused',
          code: 'tavrod_rollback_no_target',
          reason: 'This server has no previous version to roll back to.'
        }
      }
      const crossing = migrationRollbackRefusal(userDataPath, environment, record.activatedAt)
      if (crossing) {
        return crossing
      }
      const slot = managedTavrodSlot(context, deployment.remotePort, args.signal)
      const targetDir = managedTavrodInstallDir(context, target)
      const targetBuildHash = await readRemoteTavrodBuildHash(slot, targetDir)
      const { countFirst, ...recount } = updateTerminalCounts((options) =>
        collectManagedTerminalCensus(userDataPath, environment, record, undefined, options)
      )
      // Recount under lock before rollback stop; this initial census closes no admission.
      const census = await countFirst()
      // Require idle because this client cannot prove the older build's daemon protocol attaches to live terminals.
      if (census.liveSessions !== 0) {
        return {
          outcome: 'refused',
          code:
            census.liveSessions === null
              ? 'tavrod_rollback_census_unavailable'
              : 'tavrod_rollback_terminals_running',
          reason:
            census.liveSessions === null
              ? 'The server did not answer how many terminals it runs. Retry when it answers.'
              : 'Close the terminals running on this server before rolling it back.'
        }
      }
      const result = await rollbackTavrod({
        ...slot,
        record,
        census,
        ...recount,
        targetBuildHash,
        targetDaemonProtocol: CURRENT_TAVROD_DAEMON_PROTOCOL
      })
      if (result.outcome !== 'rolled-back') {
        return result
      }
      const readiness = await probeActiveTavrodReadiness(
        { ...slot, remoteInstallDir: targetDir },
        { buildHash: targetBuildHash, fullVersion: result.target }
      )
      const updated = await refreshMaintainedTavrodPairing(userDataPath, environment.id, readiness)
      await followLaunchedServerPort(userDataPath, environment.id)
      return {
        outcome: 'rolled-back',
        environment: redactRuntimeEnvironment(updated),
        activeVersion: result.target,
        discarded: result.discarded
      }
    }
  )
}

/** A post-activation migration is absent from the rollback snapshot; restoring it would discard imported state. */
function migrationRollbackRefusal(
  userDataPath: string,
  environment: KnownRuntimeEnvironment,
  activatedAt: string | null
): TavrodManagedRollbackResult | null {
  if (findIncompleteManagedTavrodMigration(userDataPath, environment.id)) {
    return {
      outcome: 'refused',
      code: 'tavrod_rollback_migration_in_progress',
      reason: 'A migration into this server is still running. Finish it before rolling back.'
    }
  }
  const migratedAt = latestTavrodMigrationInto(userDataPath, environment)
  if (migratedAt && (activatedAt === null || Date.parse(activatedAt) < Date.parse(migratedAt))) {
    return {
      outcome: 'refused',
      code: 'tavrod_rollback_crosses_migration',
      reason:
        "The previous version's state predates the projects migrated onto this server; " +
        'rolling back would lose them. Deploy forward instead.'
    }
  }
  return null
}
