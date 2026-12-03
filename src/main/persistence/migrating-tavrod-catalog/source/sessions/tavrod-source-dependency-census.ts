import type { TavrodMigrationManifest } from '../../../../../shared/tavrod-migration/tavrod-migration-manifest'
import {
  TAVROD_MIGRATION_DEPENDENCY_KINDS,
  type TavrodMigrationDependencyKind
} from '../../../../../shared/tavrod-migration/tavrod-migration-preflight'
import type { PersistedState } from '../../../../../shared/tavro-profiles/persisted-state-types'
import type { TerminalScrollbackSnapshotStorage } from '../../../../pty/scrollback/terminal-scrollback-snapshots'
import {
  inspectTavrodMigrationSourceSessions,
  type TavrodMigrationSourceSessionInspection
} from './tavrod-source-session-dependencies'
import {
  collectTavrodMigrationSourceDormantState,
  tavrodMigrationLeavesBehind
} from '../dormancy/tavrod-source-dormant-state'
import {
  createTavrodMigrationSourceScope,
  tavrodMigrationOwnerMatchesScope,
  tavrodMigrationPartitionScope,
  type TavrodMigrationSourceScope
} from '../catalog/tavrod-source-scope'
import { paneBelongsToTabs } from '../../../../../shared/workspace-session/workspace-session-pane-ownership'

export type TavrodMigrationSourceDependencyCensus = {
  totalCount: number
  counts: Record<TavrodMigrationDependencyKind, number>
  /** Blocker names and remedies where available. */
  names?: Partial<Record<TavrodMigrationDependencyKind, string[]>>
}

export function collectTavrodMigrationUntransferredDependencyCensus(
  state: PersistedState,
  manifest: TavrodMigrationManifest,
  storage?: TerminalScrollbackSnapshotStorage
): TavrodMigrationSourceDependencyCensus {
  const scope = createTavrodMigrationSourceScope({
    source: manifest.source,
    catalog: manifest.payload,
    repos: state.repos
  })
  const sessions = inspectTavrodMigrationSourceSessions(state, {
    hostId: scope.hostId,
    ownerMatches: (ownerKey, partitionHostId) =>
      tavrodMigrationOwnerMatchesScope(
        ownerKey,
        tavrodMigrationPartitionScope(scope, partitionHostId)
      )
  })
  const dormant = collectTavrodMigrationSourceDormantState(
    state,
    manifest.source,
    manifest.payload,
    storage,
    manifest.destinationEnvironmentId
  )
  const counts: Record<TavrodMigrationDependencyKind, number> = {
    ...dormant.blockedCounts,
    'terminal-lease': state.sshRemotePtyLeases.filter(
      (lease) => lease.targetId === scope.targetId && lease.state !== 'terminated'
    ).length,
    // Retained recoveries can stay behind; the terminal gate still requires exit.
    'terminal-recovery': tavrodMigrationLeavesBehind(state, scope.targetId)
      ? 0
      : countTerminalRecoveryState(state, scope, sessions)
  }
  return {
    counts,
    totalCount: TAVROD_MIGRATION_DEPENDENCY_KINDS.reduce((total, kind) => total + counts[kind], 0),
    names: {
      ...(dormant.blockedSessionItems.length > 0
        ? { 'workspace-session': dormant.blockedSessionItems }
        : {}),
      ...(dormant.runningAutomationItems.length > 0
        ? { 'automation-run': dormant.runningAutomationItems }
        : {})
    }
  }
}

// The terminal gate proves recovery leases exited; hook aliases add no independent terminal ownership.
function countTerminalRecoveryState(
  state: PersistedState,
  scope: TavrodMigrationSourceScope,
  sessions: TavrodMigrationSourceSessionInspection
): number {
  return state.migrationUnsupportedPtyEntries.filter(
    (entry) =>
      tavrodMigrationOwnerMatchesScope(entry.worktreeId, scope) ||
      (entry.tabId ? sessions.tabIds.has(entry.tabId) : false) ||
      sessions.ptyIds.has(entry.ptyId) ||
      (entry.paneKey ? paneBelongsToTabs(entry.paneKey, sessions.tabIds) : false)
  ).length
}
