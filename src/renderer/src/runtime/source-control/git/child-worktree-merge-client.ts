import type { ExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import type {
  ChildWorktreeMergePreflightResult,
  ChildWorktreeMergeResult,
  ChildWorktreeMergeStrategy
} from '../../../../../shared/workspace/review/child-worktree-merge-types'
import { translate } from '@/i18n/i18n'

export type ChildWorktreeMergeClientTarget = {
  hostId: ExecutionHostId
  parentWorktreePath: string
  childWorktreePath: string
  connectionId?: string
}

/** Route child-to-parent merge preflight to the owning host; never fall back to local for remote hosts. */
export async function inspectRuntimeChildWorktreeMerge(
  target: ChildWorktreeMergeClientTarget
): Promise<ChildWorktreeMergePreflightResult> {
  if (target.hostId !== 'local' || !window.api?.git?.inspectChildWorktreeMerge) {
    return {
      ok: false,
      childBranch: null,
      parentBranch: null,
      childHead: null,
      parentHead: null,
      commitsAhead: 0,
      childDirty: false,
      parentDirty: false,
      conflictInProgress: false,
      blockedReasons: ['host-unsupported']
    }
  }
  return window.api.git.inspectChildWorktreeMerge({
    parentWorktreePath: target.parentWorktreePath,
    childWorktreePath: target.childWorktreePath,
    ...(target.connectionId ? { connectionId: target.connectionId } : {})
  })
}

/** Execute a child-to-parent Git merge on the owning host, failing clearly when remote host lacks support. */
export async function mergeRuntimeChildWorktree(
  target: ChildWorktreeMergeClientTarget & {
    strategy?: ChildWorktreeMergeStrategy
    abortOnConflict?: boolean
    commitMessage?: string
  }
): Promise<ChildWorktreeMergeResult> {
  if (target.hostId !== 'local' || !window.api?.git?.mergeChildWorktree) {
    return {
      ok: false,
      blockedReasons: ['host-unsupported'],
      error: translate(
        'auto.runtime.childWorktreeMerge.hostUnsupported',
        'Merging a child workspace requires a local host or an updated remote Tavro host.'
      )
    }
  }
  return window.api.git.mergeChildWorktree({
    parentWorktreePath: target.parentWorktreePath,
    childWorktreePath: target.childWorktreePath,
    ...(target.strategy ? { strategy: target.strategy } : {}),
    ...(target.abortOnConflict !== undefined ? { abortOnConflict: target.abortOnConflict } : {}),
    ...(target.commitMessage ? { commitMessage: target.commitMessage } : {}),
    ...(target.connectionId ? { connectionId: target.connectionId } : {})
  })
}
