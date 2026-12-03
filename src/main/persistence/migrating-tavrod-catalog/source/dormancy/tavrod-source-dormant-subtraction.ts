import type { TavrodMigrationManifest } from '../../../../../shared/tavrod-migration/tavrod-migration-manifest'
import type { PersistedState } from '../../../../../shared/tavro-profiles/persisted-state-types'
import { subtractTavrodSourceWorktreeMetadata } from '../worktrees/tavrod-source-worktree-metadata'
import { subtractTavrodMigrationSourceAutomationState } from '../automations/tavrod-source-automation-subtraction'
import { subtractTavrodMigrationSourceWorkspaceSession } from '../sessions/tavrod-source-workspace-session-subtraction'
import { subtractTavrodMigrationClientState } from '../clients/tavrod-source-client-subtraction'

/** Mutate a delta-view copy only. */
export function subtractTavrodMigrationSourceDormantState(
  state: PersistedState,
  manifest: TavrodMigrationManifest
): void {
  // Include state a downgraded build added even when the manifest had none.
  subtractTavrodSourceWorktreeMetadata(state, manifest)
  subtractTavrodMigrationSourceAutomationState(state, manifest)
  const dormant = manifest.payload.dormantState
  if (!dormant) {
    return
  }
  dormant.worktreeLineage.forEach((entry) => delete state.worktreeLineageById[entry.sourceKey])
  dormant.workspaceLineage.forEach(
    (entry) => delete state.workspaceLineageByChildKey[entry.sourceKey]
  )
  for (const preset of dormant.sparsePresets) {
    const remaining = (state.sparsePresetsByRepo[preset.repoId] ?? []).filter(
      (entry) => entry.id !== preset.id
    )
    if (remaining.length > 0) {
      state.sparsePresetsByRepo[preset.repoId] = remaining
    } else {
      delete state.sparsePresetsByRepo[preset.repoId]
    }
  }
  for (const entry of dormant.retiredWorktreeNames) {
    delete state.retiredWorktreeNamesByRepo?.[entry.repoId]
  }
  subtractTavrodMigrationSourceWorkspaceSession(state, manifest)
  subtractTavrodMigrationClientState(state, manifest)
  // Retain snapshot files: the prior durable profile and rollback evidence can still reference them.
}
