import type { TavrodTerminalCensus } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-terminal-census'
import type { TavrodRollbackResult } from '../install/tavrod-remote-rollback'

export function rollbackRecountRefusal(census: TavrodTerminalCensus): TavrodRollbackResult | null {
  const live = census.liveSessions
  if (live === 0) {
    return null
  }
  return {
    outcome: 'refused',
    code: live === null ? 'tavrod_rollback_census_unavailable' : 'tavrod_rollback_terminals_running',
    reason:
      live === null
        ? 'The server did not answer how many terminals it runs. Retry when it answers.'
        : 'A terminal opened on this server before it could be stopped; close it, then retry.'
  }
}

export const ROLLBACK_STALE_COUNT: TavrodRollbackResult = {
  outcome: 'refused',
  code: 'tavrod_rollback_census_unavailable',
  reason: 'The terminal count went stale before the server could be stopped. Retry the rollback.'
}
