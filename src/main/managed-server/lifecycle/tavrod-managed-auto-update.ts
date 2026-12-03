import {
  planManagedTavrodAutoUpdate,
  type ManagedTavrodAutoUpdateSkip
} from './tavrod-managed-update-decision'
import { TavrodCrashLoopError } from './tavrod-managed-crash-loop'
import { materializeTavrodArtifact } from '../../tavrod/artifact-slots/tavrod-artifact-materializer'
import {
  TavrodArtifactsUnavailableError,
  TavrodHostUnsupportedError
} from '../../tavrod/diagnostics/tavrod-host-unavailable'
import { findIncompleteManagedTavrodMigration } from './tavrod-managed-migration-status'
import { TAVROD_ACTIVATION_FENCE_BUSY_CODE } from '../activation/tavrod-activation-fence-hold'
import { resolveLinkedTavrodContext } from './tavrod-managed-runtime-context'
import { runManagedTavrodUpdate } from './tavrod-runtime-maintenance'
import { withManagedTavrodLifecycle } from './tavrod-managed-lifecycle'
import type { TavrodUpdateDeferCode } from '../activation/tavrod-update-plan'
import { readLocalFullVersion } from '../install/remote-versioned-install'

export type ManagedTavrodAutoUpdateOutcome =
  | { outcome: 'skipped'; reason: ManagedTavrodAutoUpdateSkip }
  | { outcome: 'updated'; activeVersion: string }
  | { outcome: 'deferred'; code: string; reason: string }
  /** Candidate rejection or update failure; consult host state before assuming the incumbent serves. */
  | { outcome: 'failed'; reason: string }

const WAITING_CODES: ReadonlySet<string> = new Set<
  TavrodUpdateDeferCode | typeof TAVROD_ACTIVATION_FENCE_BUSY_CODE
>([
  TAVROD_ACTIVATION_FENCE_BUSY_CODE,
  'tavrod_update_terminals_running',
  'tavrod_update_terminal_census_unavailable',
  'tavrod_update_strands_live_terminals',
  'tavrod_update_daemon_protocol_unverifiable',
  'tavrod_update_ends_in_process_terminals'
])

/** Temporary deferrals retry on later connects; interrupted activations require recovery. */
export function isWaitingTavrodUpdateDeferral(code: string): boolean {
  return WAITING_CODES.has(code)
}

export async function autoUpdateManagedTavrodEnvironment(
  userDataPath: string,
  args: {
    environmentId: string
    appVersion: string
    /** Read under the lifecycle lock to observe prior overlapping attempts. */
    failedBefore: () => boolean
    onUpdating: () => void
  }
): Promise<ManagedTavrodAutoUpdateOutcome> {
  return await withManagedTavrodLifecycle(userDataPath, args.environmentId, async (managed) => {
    // Restarting during migration would race cutover staging.
    if (findIncompleteManagedTavrodMigration(userDataPath, managed.environment.id)) {
      return { outcome: 'skipped', reason: 'migrating' }
    }
    const context = await resolveLinkedTavrodContext(managed.environment, managed.deployment)
    const candidateVersion = await bundledManagedTavrodVersion(context.serverTarget)
    const plan = planManagedTavrodAutoUpdate({
      record: context.activationRecord,
      candidateVersion,
      appVersion: args.appVersion,
      failedBefore: args.failedBefore()
    })
    if (plan.action === 'skip') {
      return { outcome: 'skipped', reason: plan.reason }
    }
    args.onUpdating()
    let lockedSkip: ManagedTavrodAutoUpdateSkip | null = null
    try {
      const result = await runManagedTavrodUpdate(userDataPath, managed, context, {
        // Another desktop may activate or stop a newer build during upload; recheck under the fence.
        admitRecord: (record) => {
          const locked = planManagedTavrodAutoUpdate({
            record,
            candidateVersion,
            appVersion: args.appVersion,
            failedBefore: false
          })
          if (locked.action === 'update') {
            return null
          }
          lockedSkip = locked.reason
          return `Auto-update skipped under the host fence: ${locked.reason}.`
        }
      })
      if (lockedSkip) {
        return { outcome: 'skipped', reason: lockedSkip }
      }
      if (result.outcome !== 'deferred') {
        return { outcome: 'updated', activeVersion: result.activeVersion }
      }
      return isWaitingTavrodUpdateDeferral(result.code)
        ? { outcome: 'deferred', code: result.code, reason: result.reason }
        : { outcome: 'failed', reason: result.reason }
    } catch (error) {
      // The host already runs this build; the brake's reason shows on its server status instead.
      if (error instanceof TavrodCrashLoopError) {
        return { outcome: 'skipped', reason: 'current' }
      }
      return { outcome: 'failed', reason: error instanceof Error ? error.message : String(error) }
    }
  })
}

type TavrodTarget = Parameters<typeof materializeTavrodArtifact>[0]

// Packaged templates cannot change during this session; avoid repeated hashing.
const bundledVersions = new Map<TavrodTarget, Promise<string | null>>()

/** This build's tavrod version for `target`; null when the build bundles none for it. */
export function bundledManagedTavrodVersion(target: TavrodTarget): Promise<string | null> {
  let version = bundledVersions.get(target)
  if (!version) {
    version = materializeTavrodArtifact(target).then(readLocalFullVersion, (error: unknown) => {
      if (
        error instanceof TavrodHostUnsupportedError ||
        error instanceof TavrodArtifactsUnavailableError
      ) {
        return null
      }
      throw error
    })
    // A transient local failure must not stick for the session.
    version.catch(() => bundledVersions.delete(target))
    bundledVersions.set(target, version)
  }
  return version
}
