import type { FolderWorkspace } from '../folder-workspaces/folder-workspace-types'
import type { Automation } from '../automations/automation-definition'
import type { AutomationRun } from '../automations/history/automation-run'
import type { TavrodMigrationManifestVersion } from './tavrod-migration-manifest-validation'
import type { ProjectGroup } from '../project/groups/project-group-types'
import type { Repo } from '../repository/repo-types'
import type { SparsePreset } from '../worktree/create-types'
import type { WorkspaceLineage, WorktreeLineage } from '../worktree/lineage-types'
import type { WorktreeMeta } from '../worktree/meta-types'
import type { RetiredNameRegistry } from '../worktree/naming/retired-name-registry'
import type { WorkspaceSessionState } from '../workspace-session/workspace-session-state-types'
import type { TavrodMigrationClientStatePayload } from './tavrod-migration-client-state'
import type {
  TavrodMigrationSnapshotUploadState,
  TavrodMigrationTerminalScrollbackSnapshot
} from './tavrod-migration-scrollback'
import type { TavrodMigrationBlobUploadState } from './tavrod-migration-blob-transfer'

import { isRecord } from './tavrod-migration-manifest-fields'

/** The relay-era SSH source: on the wire it never carries `kind` (see tavrod-migration-source-kind). */
export type TavrodMigrationSshManifestSource = {
  sshTargetId: string
  sshTargetGeneration: number | null
  targetLabel: string
}

/** Explicit desktop WSL project scope prevents destination path inference; generation orders delta moves. */
export type TavrodMigrationLocalWslManifestSource = {
  kind: 'local-wsl'
  distro: string
  /** The distro's registry id, when known: a re-registered distro of the same name is another one. */
  distroGuid?: string
  scopeRepoIds: string[]
  scopeFolderWorkspaceIds: string[]
  generation: number
}

export type TavrodMigrationManifestSource =
  | TavrodMigrationSshManifestSource
  | TavrodMigrationLocalWslManifestSource

export type TavrodMigrationCatalogPayload = {
  repositories: Repo[]
  projectGroups: ProjectGroup[]
  folderWorkspaces: FolderWorkspace[]
  dormantState?: TavrodMigrationDormantStatePayload
}

export type TavrodMigrationDormantWorktreeMeta = {
  sourceKey: string
  worktreeId: string
  meta: WorktreeMeta
}

export type TavrodMigrationDormantWorktreeLineage = {
  sourceKey: string
  worktreeId: string
  lineage: WorktreeLineage
}

export type TavrodMigrationDormantWorkspaceLineage = {
  sourceKey: string
  childWorkspaceKey: string
  lineage: WorkspaceLineage
}

export type TavrodMigrationDormantRetiredNames = {
  repoId: string
  registry: RetiredNameRegistry
}

export type TavrodMigrationDormantRetirementNamespace = {
  sourceNamespaceKeys: string[]
  namespaceKey: string
  registry: RetiredNameRegistry
}

export type TavrodMigrationAutomationRunHistoryRef = {
  sha256: string
  byteLength: number
}

export type TavrodMigrationDormantStatePayload = {
  version: 1
  worktreeMeta: TavrodMigrationDormantWorktreeMeta[]
  worktreeLineage: TavrodMigrationDormantWorktreeLineage[]
  workspaceLineage: TavrodMigrationDormantWorkspaceLineage[]
  sparsePresets: SparsePreset[]
  retiredWorktreeNames: TavrodMigrationDormantRetiredNames[]
  retiredWorktreeNamespaces: TavrodMigrationDormantRetirementNamespace[]
  workspaceSession?: WorkspaceSessionState
  terminalScrollbackSnapshots?: TavrodMigrationTerminalScrollbackSnapshot[]
  automations?: Automation[]
  /** Inline runs, as older desktops send them; never alongside `automationRunHistory`. */
  automationRuns?: AutomationRun[]
  /** Digest of the runs sent as an `automation-run-history` blob, so history never bounds the manifest. */
  automationRunHistory?: TavrodMigrationAutomationRunHistoryRef
  /** Client-owned durable intent projected to the destination authority. */
  clientState?: TavrodMigrationClientStatePayload
}

export type TavrodMigrationManifest = {
  version: TavrodMigrationManifestVersion
  migrationId: string
  createdAt: string
  source: TavrodMigrationManifestSource
  payload: TavrodMigrationCatalogPayload
  /** Destination runtime identity used to re-key desktop routing after commit. */
  destinationEnvironmentId?: string
  manifestSha256: string
}

export type TavrodMigrationImportReceipt = {
  version: TavrodMigrationManifestVersion
  migrationId: string
  manifestSha256: string
  source: TavrodMigrationManifestSource
  importedAt: string
  repositoryIds: string[]
  projectGroupIds: string[]
  folderWorkspaceIds: string[]
}

export type TavrodMigrationStagedCatalog = {
  version: TavrodMigrationManifestVersion
  manifest: TavrodMigrationManifest
  stagedAt: string
}

export type TavrodMigrationCatalogState =
  | {
      state: 'absent'
      migrationId: string
      manifestSha256: string
    }
  | {
      state: 'staged'
      migrationId: string
      manifestSha256: string
      stagedAt: string
      snapshotUploads?: TavrodMigrationSnapshotUploadState[]
      /** Blobs staged so far; absent from hosts without the blob channel. */
      blobUploads?: TavrodMigrationBlobUploadState[]
    }
  | {
      state: 'committed'
      migrationId: string
      manifestSha256: string
      receipt: TavrodMigrationImportReceipt
    }

export type TavrodMigrationCatalogAbortResult = TavrodMigrationCatalogState & {
  aborted: boolean
  durableAbsent?: true
}

export type TavrodMigrationCatalogReference = Pick<
  TavrodMigrationManifest,
  'migrationId' | 'manifestSha256'
>

/** An abort by reference: no receipt, since an evicted one is rebuilt only from the manifest. */
export type TavrodMigrationCatalogReferenceAbortResult = TavrodMigrationCatalogReference & {
  state: 'absent' | 'committed'
  aborted: boolean
  durableAbsent?: true
  /** The receipt was flushed before this answer; older hosts never send it. */
  durableCommitted?: true
}

export function tavrodMigrationManifestHashInput(
  manifest: Omit<TavrodMigrationManifest, 'manifestSha256'>
): string {
  return serializeTavrodMigrationValue(manifest)
}

export function serializeTavrodMigrationValue(value: unknown): string {
  return JSON.stringify(canonicalizeJsonValue(value))
}

function canonicalizeJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalizeJsonValue)
  }
  if (!isRecord(value)) {
    return value
  }
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, entry]) => entry !== undefined)
      .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
      .map(([key, entry]) => [key, canonicalizeJsonValue(entry)])
  )
}
