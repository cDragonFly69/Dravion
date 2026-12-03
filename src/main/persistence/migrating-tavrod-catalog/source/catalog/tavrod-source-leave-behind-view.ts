// Offer "Move anyway" only when a consent-free preview shows it clears the blockers.
import type { StoreRuntimeState } from '../../../loading-store/store-runtime-state'
import { collectTavrodMigrationUntransferredDependencyCensus } from '../sessions/tavrod-source-dependency-census'
import { collectTavrodMigrationSourceDormantState } from '../dormancy/tavrod-source-dormant-state'
import type { TavrodMigrationDeltaView } from './tavrod-source-delta-view'

export function createTavrodMigrationLeaveBehindView(
  runtime: Pick<StoreRuntimeState, 'state' | 'terminalScrollbackSnapshotStorage'>,
  targetId: string
): TavrodMigrationDeltaView {
  // Read-only collectors make a shallow copy sufficient.
  const state = {
    ...runtime.state,
    sshTargets: runtime.state.sshTargets.map((target) =>
      target.id === targetId
        ? { ...target, managedServerLeaveBehind: { confirmedAt: new Date(0).toISOString() } }
        : target
    )
  }
  const storage = runtime.terminalScrollbackSnapshotStorage
  return {
    getRepos: () => state.repos,
    getFolderWorkspaces: () => state.folderWorkspaces,
    getProjectGroups: () => state.projectGroups,
    collectTavrodMigrationSourceDormantState: (source, catalog, destinationEnvironmentId) =>
      collectTavrodMigrationSourceDormantState(
        state,
        source,
        catalog,
        storage,
        destinationEnvironmentId
      ).payload,
    inspectTavrodMigrationUntransferredDependencies: (manifest) =>
      collectTavrodMigrationUntransferredDependencyCensus(state, manifest, storage)
  }
}
