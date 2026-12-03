import { useEffect } from 'react'
import type { GitUpstreamStatus } from '../../../../../../shared/git/status/git-status-types'
import type { SourceControlWorktreeOperationState } from '../panel/use-worktree-operation-state'
import type { TavroRebaseMarker } from '../panel/worktree-operation-store'
import { tavroRebaseMarkerIsRetired, tavroRebaseMarkerMatches } from './tavro-rebase-marker'

/** After Tavro's own rebase, hide Pull/Sync/FF/Push while the branch still diverges from the same tip. */
export function useTavroRebaseMarker({
  branchName,
  operationStore,
  tavroRebase,
  remoteStatus
}: {
  branchName: string
  operationStore: SourceControlWorktreeOperationState['operationStore']
  tavroRebase: TavroRebaseMarker | null
  remoteStatus: GitUpstreamStatus | undefined
}): boolean {
  const applies =
    tavroRebase !== null && tavroRebaseMarkerMatches(tavroRebase, branchName, remoteStatus)
  const retired =
    tavroRebase !== null && tavroRebaseMarkerIsRetired(tavroRebase, branchName, remoteStatus)
  // Readings right after the rebase are still pre-rebase ones; only a seen match arms mismatch retirement.
  const promote = applies && tavroRebase?.state === 'done'
  const matchedBehind = remoteStatus?.behind
  useEffect(() => {
    const current = operationStore.getState().tavroRebase
    if (retired) {
      operationStore.setState({ tavroRebase: null })
    } else if (promote && current) {
      operationStore.setState({
        tavroRebase: { ...current, state: 'active', behind: matchedBehind }
      })
    }
  }, [matchedBehind, operationStore, promote, retired])
  return applies && !retired
}
