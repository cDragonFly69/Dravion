import type { PublicKnownRuntimeEnvironment } from '../host-catalog/runtime-environments'
import type { TavrodTerminalCensus } from './tavrod-terminal-census'
import type { TavrodMigrationBlocker } from '../../tavrod-migration/tavrod-migration-preflight'
import type { TavrodMigrationSourceCutoverPhase } from '../../tavrod-migration/tavrod-migration-source-cutover'
import type { TavrodDaemonRetirementVerdict } from './tavrod-stop-request'
import type { SshManagedServerLinkedProject } from '../ssh/ssh-types'
import type { TavrodStaleLockEvidence } from './tavrod-stale-lock-reclaim'

export const TAVROD_MANAGED_REMOTE_PORT = 6_768

/** Refused because terminals are, or may be, still running on the host. */
export type TavrodManagedRefusal = {
  outcome: 'refused'
  verdict: 'live' | 'unverifiable'
  code: string
  reason: string
  /** Only saved state blocks, which a confirmed "Move anyway" leaves on this desktop. */
  canLeaveBehind?: true
}

export type TavrodManagedDeferral = {
  outcome: 'deferred'
  candidateVersion: string
  code: string
  reason: string
  /** False when force cannot make the rejected lifecycle transition safe. */
  forceable?: boolean
}

/** The one deferral Update anyway may pass: counted terminals the daemon carries across. */
export const TAVROD_UPDATE_TERMINALS_RUNNING_CODE = 'tavrod_update_terminals_running'

/** Deferrals over a census no daemon answered; force passes them only once the candidate proves no daemon is running. */
const TAVROD_UPDATE_UNCOUNTED_TERMINALS_CODES: ReadonlySet<string> = new Set([
  'tavrod_update_terminal_census_unavailable',
  'tavrod_update_daemon_protocol_unverifiable'
])

/** Forcing these may end terminals the server runs itself, so the user confirms that first. */
export function isTavrodUncountedTerminalsDeferral(code: string): boolean {
  return TAVROD_UPDATE_UNCOUNTED_TERMINALS_CODES.has(code)
}

/** Update anyway passes counted live-terminal deferrals, preserves version admission, and requires the confirmed incumbent build. */
export type TavrodManagedPastLiveTerminals = {
  incumbentVersion: string | null
  /** The terminal count was unknown; the user accepted that terminals the server runs itself end. */
  uncounted?: true
}

export type TavrodManagedDeployResult =
  | {
      outcome: 'created' | 'updated' | 'already-current'
      environment: PublicKnownRuntimeEnvironment
      activeVersion: string
    }
  | TavrodManagedDeferral

export type TavrodManagedRollbackResult =
  | {
      outcome: 'rolled-back'
      environment: PublicKnownRuntimeEnvironment
      activeVersion: string
      discarded: string[]
    }
  | { outcome: 'refused' | 'failed'; code: string; reason: string }

/** A recovery that needs the operator to accept restoring a snapshot over changed state. */
export const TAVROD_RECOVERY_CHANGED_STATE_CODE = 'tavrod_recovery_changed_state'

export type TavrodManagedRecoveryResult =
  | { outcome: 'none' }
  | { outcome: 'pending'; code: string; reason: string }
  | {
      outcome: 'recovered'
      resolution: 'committed' | 'restored-incumbent'
      activeVersion: string | null
      environment: PublicKnownRuntimeEnvironment
    }
  | TavrodManagedRefusal

/** Only a proven `exited` unlinks the server locally; anything less keeps it linked. */
export type TavrodManagedStopResult =
  | {
      outcome: 'unlinked'
      verdict: 'exited'
      environmentId: string
      sshTargetId: string
      stoppedVersion: string | null
      retirement: TavrodDaemonRetirementVerdict | null
    }
  | TavrodManagedRefusal

/** Refuse restart with live or unverifiable terminals: the daemon outlives tavrod and retains its inherited environment. */
export type TavrodManagedRestartResult =
  | { outcome: 'restarted'; environmentId: string }
  | { outcome: 'terminals-running'; liveSessions: number | null }
  | { outcome: 'not-restarted'; reason: string }

/** A dry run, or a confirmation pinned to the lock record that dry run showed. */
export type TavrodManagedStaleLockReclaimRequest =
  | { yes: false }
  | { yes: true; expectNonce: string }

/** `tavrod --reclaim-stale-lock` run on a managed host's active slot (#32177). */
export type TavrodManagedStaleLockReclaimResult =
  | {
      status: 'none' | 'eligible' | 'refused'
      message: string
      lockPath: string
      evidence?: TavrodStaleLockEvidence
    }
  /** `notRestarted` says why the server did not start again once its lock was cleared. */
  | {
      status: 'reclaimed'
      environmentId: string
      message: string
      lockPath: string
      /** The record the reclaim acted on. */
      evidence?: TavrodStaleLockEvidence
      notRestarted?: string
    }
  /** No remote reclaim occurred. reclaimWithoutPin requires manual reclaim because the host cannot pin confirmation;
   * otherwise lockPath names the lock to delete manually. */
  | { status: 'unsupported'; message: string; lockPath?: string; reclaimWithoutPin?: true }
  /** The slot runs the command but gave no answer this client understands; nothing is known. */
  | { status: 'no-answer'; message: string }
  /** Another lifecycle step holds the host; nothing changed. */
  | { status: 'busy'; message: string }

/** Forget only unlinks this desktop; an unreachable server may still run, so its verdict remains unverifiable. */
export type TavrodManagedForgetResult =
  | {
      outcome: 'forgotten'
      verdict: 'unverifiable'
      environmentId: string
      sshTargetId: string
    }
  | TavrodManagedRefusal

export type TavrodManagedCancelStopResult =
  | { outcome: 'none' }
  /** The stop was withdrawn before tavrod acted on it; the server keeps serving. */
  | { outcome: 'canceled'; activeVersion: string }
  /** tavrod had already exited; finish with stop to unlink the server. */
  | { outcome: 'already-stopped' }
  | TavrodManagedRefusal

export type TavrodManagedRuntimeStatus = {
  environmentId: string
  sshTargetId: string
  activeVersion: string | null
  previousVersion: string | null
  activatedAt: string | null
  rollbackAvailable: boolean
  recovery:
    | {
        operation: 'activate'
        phase: 'prepared' | 'incumbent-stopped' | 'snapshot-captured' | 'candidate-ready'
        version: string
        startedAt: string
      }
    | {
        operation: 'rollback'
        phase:
          | 'prepared'
          | 'incumbent-stopped'
          | 'rescue-captured'
          | 'rollback-state-restored'
          | 'target-ready'
        version: string
        startedAt: string
      }
    | {
        operation: 'decommission'
        phase: 'prepared' | 'stop-dispatched' | 'process-exited'
        version: string
        startedAt: string
      }
    | null
  /** Terminals the daemon runs; `null` counts are unverifiable and block updates and stops. */
  terminals: TavrodTerminalCensus
  /** An unfinished dormant migration into this server; a rollback is refused while it runs. */
  migration: {
    migrationId: string
    phase: TavrodMigrationSourceCutoverPhase
    startedAt: string
  } | null
  /** The last update this client deferred for this server, cleared once one goes through. */
  deferredUpdate: (TavrodManagedDeferral & { deferredAt: string }) | null
  /** The Tavro release that activated `activeVersion`; absent when unknown or from older desktops. */
  activeAppVersion?: string | null
  /** This desktop's bundled build when Update would move the host to it; absent from older desktops. */
  availableUpdate?: string | null
}

export type TavrodManagedConversionResult =
  | {
      /** Committed on the server and retired from the SSH host. */
      outcome: 'converted'
      environment: PublicKnownRuntimeEnvironment
      migrationId: string
      /** Projects the server already held, so this desktop's own state for them did not move. */
      linkedProjects?: SshManagedServerLinkedProject[]
      /** Moved automations the server would not re-enable; they stay off there. */
      automationsLeftDisabled?: number
    }
  | TavrodManagedDeferral
  | TavrodManagedRefusal

export type TavrodManagedPendingMigrationRow = {
  migrationId: string
  environmentId: string
  name: string
  sshTargetId: string
  phase: TavrodMigrationSourceCutoverPhase
  startedAt: string
}

export type TavrodDeltaMoveRow = {
  kind: 'repository' | 'folder-workspace' | 'project-group'
  id: string
  label: string
}

/** What moving a host's newer projects would add, and what the server will keep as it is. */
export type TavrodDeltaMovePreview = {
  sshTargetId: string
  environmentId: string
  added: TavrodDeltaMoveRow[]
  /** Projects an older build changed or removed; the server keeps its own copy of these. */
  notReflected: { edited: TavrodDeltaMoveRow[]; removed: TavrodDeltaMoveRow[] }
  blockers: TavrodMigrationBlocker[]
}

export type TavrodDeltaMoveResult =
  | { outcome: 'moved'; migrationId: string }
  | { outcome: 'refused'; code: string; reason: string; blockers?: TavrodMigrationBlocker[] }
