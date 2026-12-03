// Rollback restores a pre-activation snapshot: older builds may not understand newer state.
// Stop, rescue, restore, then launch; the rescue and fenced journal allow recovery of interrupted steps.
import { logTavrodActivationOutcome } from '../activation/tavrod-activation-outcome-log'
import type { TavrodHostTransport } from './tavrod-host-transport'
import type { TavrodActivationRecord } from '../activation/tavrod-activation-record'
import type { TavrodTerminalCensus } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-terminal-census'
import type { TavrodActivationVerdict } from '../activation/tavrod-activation-gate'
import type { TavrodDaemonProtocolFacts } from '../activation/tavrod-daemon-protocol-crossing'
import { readTavrodActivationRecord } from '../activation/tavrod-activation-record-store'
import { sameTavrodActivationRecord } from '../activation/tavrod-activation-transaction'
import type { RemoteHostPlatform } from '../../ssh/remote-host/ssh-remote-platform'
import {
  resolveTavrodActivationReadinessTimeout,
  withTavrodActivationLock
} from '../activation/tavrod-activation-lock'
import { tavrodActivationFenceRefusal } from '../activation/tavrod-activation-fence-hold'
import { TAVROD_STARTUP_READINESS_TIMEOUT_MS } from '../../../shared/remote-runtime/tavrod-distribution/tavrod-profile-preflight'
import { rollbackTavrodLocked } from '../lifecycle/tavrod-rollback-transition'

export type TavrodRollbackOptions = {
  conn: TavrodHostTransport
  host: RemoteHostPlatform
  remoteHome: string
  record: TavrodActivationRecord
  nodePath: string
  userDataDir: string
  bindHost: string
  port: number
  census: TavrodTerminalCensus
  /** Close terminal admission, then recount under the host lock; any failure is unverifiable. */
  recountCensus: () => Promise<TavrodTerminalCensus>
  /** Reopen admission if rollback leaves the incumbent serving. */
  releaseIncumbentAdmission: () => Promise<void>
  /** Expected hash from the client's copy of the rollback target. */
  targetBuildHash: string
  /** Protocol facts from the same target bytes. */
  targetDaemonProtocol: TavrodDaemonProtocolFacts
  readinessTimeoutMs?: number
  now?: () => Date
  sleep?: (ms: number) => Promise<void>
  signal?: AbortSignal
}

export type TavrodRollbackResult =
  | { outcome: 'rolled-back'; target: string; discarded: string[]; verdict: TavrodActivationVerdict }
  | { outcome: 'refused'; code: string; reason: string }
  | { outcome: 'failed'; code: string; reason: string }

export async function rollbackTavrod(input: TavrodRollbackOptions): Promise<TavrodRollbackResult> {
  const options = {
    ...input,
    readinessTimeoutMs: resolveTavrodActivationReadinessTimeout(
      input.readinessTimeoutMs,
      TAVROD_STARTUP_READINESS_TIMEOUT_MS
    )
  }
  return logTavrodActivationOutcome(
    `rollback to ${options.record.previous ?? 'none'}`,
    () =>
      withTavrodActivationLock(
        options,
        async (lock) => {
          if (
            !sameTavrodActivationRecord(await readTavrodActivationRecord(options), options.record)
          ) {
            return {
              outcome: 'refused',
              code: 'tavrod_rollback_record_changed',
              reason:
                'The host activation record changed while this rollback was waiting. Refresh the ' +
                'host state and review the new rollback target before trying again.'
            }
          }
          return rollbackTavrodLocked(options, lock)
        },
        async () => {
          const { code, reason } = await tavrodActivationFenceRefusal(options, 'rollback')
          return { outcome: 'refused', code, reason }
        }
      ),
    ['rolled-back']
  )
}
