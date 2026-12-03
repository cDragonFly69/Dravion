/** Which census an activation may plan on, and when it asks the candidate which daemons are alive. */
import type { TavrodDeployOptions } from '../install/tavrod-remote-deploy'
import type { TavrodActivationRecord } from './tavrod-activation-record'
import { planTavrodUpdate, type TavrodUpdateForce } from './tavrod-update-plan'
import {
  isAnsweredTavrodTerminalCensus,
  type TavrodTerminalCensus,
  UNVERIFIABLE_TAVROD_TERMINAL_CENSUS
} from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-terminal-census'
import {
  censusNeedsHostDaemonProtocols,
  CURRENT_TAVROD_DAEMON_PROTOCOL
} from './tavrod-daemon-protocol-crossing'

export type TavrodUpdatePlan = ReturnType<typeof planTavrodUpdate>

export function countedLockedRecord(
  options: Pick<TavrodDeployOptions, 'censusRecord'>,
  record: TavrodActivationRecord
): boolean {
  const counted = options.censusRecord
  return (
    !counted || (counted.active === record.active && counted.activatedAt === record.activatedAt)
  )
}

/** A census of another incumbent cannot authorize stopping this one. */
export function censusForLockedRecord(
  options: Pick<TavrodDeployOptions, 'censusRecord' | 'census'>,
  record: TavrodActivationRecord
): TavrodTerminalCensus {
  return countedLockedRecord(options, record) ? options.census : UNVERIFIABLE_TAVROD_TERMINAL_CENSUS
}

/** Old hosts cannot name mixed generations, nor a dead daemon count sessions; the candidate can. */
export function asksCandidateForLiveDaemons(
  census: TavrodTerminalCensus,
  force: TavrodUpdateForce | undefined
): boolean {
  // Only full force probes an uncounted census: a failed probe must not mark a deferred host incompatible.
  return (
    censusNeedsHostDaemonProtocols(census) ||
    (force === true && census.liveSessions === null && isAnsweredTavrodTerminalCensus(census))
  )
}

export function tavrodUpdatePlanner(
  record: TavrodActivationRecord,
  candidateVersion: string,
  force: TavrodUpdateForce | undefined
): (census: TavrodTerminalCensus, hostDaemonProtocols?: readonly number[]) => TavrodUpdatePlan {
  return (census, hostDaemonProtocols) =>
    planTavrodUpdate({
      record,
      candidateVersion,
      census,
      candidateDaemonProtocol: CURRENT_TAVROD_DAEMON_PROTOCOL,
      ...(hostDaemonProtocols ? { hostDaemonProtocols } : {}),
      ...(force !== undefined ? { force } : {})
    })
}
