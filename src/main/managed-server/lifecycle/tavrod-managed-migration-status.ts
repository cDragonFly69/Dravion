import {
  isRetainedTavrodMigrationSourceCutover,
  type TavrodMigrationSourceCutover
} from '../../../shared/tavrod-migration/tavrod-migration-source-cutover'
import {
  getTavrodSshDeployment,
  type KnownRuntimeEnvironment
} from '../../../shared/remote-runtime/host-catalog/runtime-environments'
import { listTavrodMigrationSourceCutovers } from '../../persistence/migrating-tavrod-catalog/cutover-journals/tavrod-migration-cutover-journal'

type TavrodManagedPendingMigration = {
  migrationId: string
  environmentId: string
  name: string
  sshTargetId: string
  phase: TavrodMigrationSourceCutover['phase']
  startedAt: string
}

/** Unreadable journals must not look like absent migrations. */
export function listPendingManagedTavrodMigrations(
  userDataPath: string
): TavrodManagedPendingMigration[] {
  return (
    listTavrodMigrationSourceCutovers(userDataPath)
      // Committed/retained journals preserve downgrade recovery, not pending migration work.
      .filter(
        (cutover) =>
          cutover.phase !== 'source-retired' && !isRetainedTavrodMigrationSourceCutover(cutover)
      )
      .map((cutover) => ({
        migrationId: cutover.migrationId,
        environmentId: cutover.destinationEnvironmentId,
        name: cutover.destinationName,
        sshTargetId: cutover.sshTargetId,
        phase: cutover.phase,
        startedAt: cutover.startedAt
      }))
  )
}

export function findIncompleteManagedTavrodMigration(
  userDataPath: string,
  environmentId: string
): TavrodManagedPendingMigration | null {
  return (
    listPendingManagedTavrodMigrations(userDataPath).find(
      (migration) => migration.environmentId === environmentId
    ) ?? null
  )
}

export function environmentMatchesManagedTavrodCutover(
  environment: KnownRuntimeEnvironment,
  cutover: TavrodMigrationSourceCutover
): boolean {
  const deployment = getTavrodSshDeployment(environment)
  return (
    environment.id === cutover.destinationEnvironmentId &&
    environment.name === cutover.destinationName &&
    deployment?.sshTargetId === cutover.sshTargetId &&
    deployment.sshTargetGeneration === cutover.sshTargetGeneration
  )
}
