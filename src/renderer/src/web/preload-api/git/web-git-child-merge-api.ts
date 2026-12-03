import { translate } from '@/i18n/i18n'
import type {
  ChildWorktreeMergePreflightResult,
  ChildWorktreeMergeResult
} from '../../../../../shared/workspace/review/child-worktree-merge-types'

export function createWebGitChildMergeApi(): {
  inspectChildWorktreeMerge: () => Promise<ChildWorktreeMergePreflightResult>
  mergeChildWorktree: () => Promise<ChildWorktreeMergeResult>
} {
  return {
    inspectChildWorktreeMerge: async () => ({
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
    }),
    mergeChildWorktree: async () => ({
      ok: false,
      blockedReasons: ['host-unsupported'],
      error: translate(
        'auto.web.web.preload.api.childMergeUnsupported',
        'Child worktree merge requires a desktop or updated remote host.'
      )
    })
  }
}
