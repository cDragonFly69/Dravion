/** Registered destinations must abort/prove empty, then unregister before fence release so later starts cannot reclaim the host. Never-registered destinations held nothing. */
import { removeManagedTavrodEnvironment } from '../../../../shared/remote-runtime/host-store/runtime-environment-managed-tavrod-store'
import { listEnvironments } from '../../../../shared/remote-runtime/host-store/runtime-environment-store'
import type { KnownRuntimeEnvironment } from '../../../../shared/remote-runtime/host-catalog/runtime-environments'
import { closeTavrodManagedTunnel } from '../../lifecycle/tavrod-managed-tunnel'
import {
  abortTavrodMigrationCutover,
  type TavrodMigrationAbortResult,
  type TavrodMigrationCutoverContext,
  type TavrodMigrationDestinationCatalog
} from './tavrod-migration-cutover-coordinator'
import { findTavrodMigrationSourceCutoverForTarget } from '../../../persistence/migrating-tavrod-catalog/cutover-journals/tavrod-migration-cutover-journal'
import {
  releaseTavrodMigrationFence,
  releaseUndeployedMigrationFence
} from '../../../ssh/migration-source/tavrod-migration-source-fence'

export async function abandonTavrodConversion(args: {
  userDataPath: string
  store: TavrodMigrationCutoverContext['store']
  claims: TavrodMigrationCutoverContext['claims']
  targetId: string
  destinationFor: (environment: KnownRuntimeEnvironment) => TavrodMigrationDestinationCatalog
}): Promise<TavrodMigrationAbortResult | 'none'> {
  const cutover = findTavrodMigrationSourceCutoverForTarget(args.userDataPath, args.targetId)
  // Committed delta chains resolve only through the delta flow.
  if (!cutover || cutover.supersedesMigrationId) {
    return 'none'
  }
  const isRegistered = async (id: string): Promise<boolean> =>
    (await listEnvironments(args.userDataPath)).some((entry) => entry.id === id)
  const environment = (await listEnvironments(args.userDataPath)).find(
    (entry) => entry.id === cutover.destinationEnvironmentId
  )
  if (!environment) {
    await releaseUndeployedMigrationFence({ ...args, isDestinationRegistered: isRegistered })
    return 'none'
  }
  const context = { ...args, destination: args.destinationFor(environment) }
  return abortTavrodMigrationCutover(context, cutover.migrationId, async (aborted) => {
    await closeTavrodManagedTunnel(environment.id).catch(() => undefined)
    await removeManagedTavrodEnvironment(args.userDataPath, environment.id)
    await releaseTavrodMigrationFence(context, aborted)
  })
}
