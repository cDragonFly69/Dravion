// Export only additions from older builds by subtracting prior migrations from a profile copy.
import type {
  TavrodMigrationCatalogPayload,
  TavrodMigrationDormantStatePayload,
  TavrodMigrationManifest,
  TavrodMigrationManifestSource
} from '../../../../../shared/tavrod-migration/tavrod-migration-manifest'
import type { FolderWorkspace } from '../../../../../shared/folder-workspaces/folder-workspace-types'
import type { ProjectGroup } from '../../../../../shared/project/groups/project-group-types'
import type { Repo } from '../../../../../shared/repository/repo-types'
import type { StoreRuntimeState } from '../../../loading-store/store-runtime-state'
import { subtractTavrodSourceCatalogState } from './tavrod-source-catalog-subtraction'
import {
  collectTavrodMigrationUntransferredDependencyCensus,
  type TavrodMigrationSourceDependencyCensus
} from '../sessions/tavrod-source-dependency-census'
import { subtractTavrodMigrationSourceDormantState } from '../dormancy/tavrod-source-dormant-subtraction'
import { collectTavrodMigrationSourceDormantState } from '../dormancy/tavrod-source-dormant-state'
import { subtractTavrodMigrationScopeWorkspaceSession } from '../sessions/tavrod-source-workspace-session-subtraction'

export type TavrodMigrationDeltaView = {
  getRepos: () => Repo[]
  getFolderWorkspaces: () => FolderWorkspace[]
  getProjectGroups: () => ProjectGroup[]
  collectTavrodMigrationSourceDormantState: (
    source: TavrodMigrationManifestSource,
    catalog: TavrodMigrationCatalogPayload,
    destinationEnvironmentId?: string
  ) => TavrodMigrationDormantStatePayload
  inspectTavrodMigrationUntransferredDependencies: (
    manifest: TavrodMigrationManifest
  ) => TavrodMigrationSourceDependencyCensus
}

/** moved includes today's edits to previously migrated rows. */
export function createTavrodMigrationDeltaView(
  runtime: Pick<StoreRuntimeState, 'state' | 'terminalScrollbackSnapshotStorage'>,
  moved: TavrodMigrationManifest
): TavrodMigrationDeltaView {
  const state = structuredClone(runtime.state)
  subtractTavrodSourceCatalogState(state, moved)
  subtractTavrodMigrationSourceDormantState(state, moved)
  // The server owns the moved projects' tabs now, even ones the older build left unmovable.
  subtractTavrodMigrationScopeWorkspaceSession(state, moved)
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
