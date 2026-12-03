import type { WorkspaceStatus } from '../../worktree/types'

export type ChildWorktreeMergeStrategy = 'merge' | 'ff-only' | 'squash'

export type ChildMergeBlockReason =
  | 'auto-merge-disabled'
  | 'child-dirty'
  | 'parent-dirty'
  | 'parent-agent-active'
  | 'child-agent-active'
  | 'conflict-in-progress'
  | 'merge-conflict'
  | 'verification-failed'
  | 'verification-missing'
  | 'no-commits-to-merge'
  | 'same-worktree'
  | 'missing-branch-ref'
  | 'host-unsupported'

export type ChildWorktreeMergePreflightResult = {
  ok: boolean
  childBranch: string | null
  parentBranch: string | null
  childHead: string | null
  parentHead: string | null
  commitsAhead: number
  childDirty: boolean
  parentDirty: boolean
  conflictInProgress: boolean
  blockedReasons: ChildMergeBlockReason[]
}

export type ChildWorktreeMergeResult =
  | {
      ok: true
      mergedCommit: string
      strategy: ChildWorktreeMergeStrategy
      alreadyUpToDate?: boolean
    }
  | {
      ok: false
      conflicted?: boolean
      conflictedFiles?: string[]
      blockedReasons?: ChildMergeBlockReason[]
      error: string
    }

/** Explicit opt-in rule controlling whether a completed child worktree may auto-merge into its parent. */
export type ChildWorktreeAutoMergeRule = {
  enabled: boolean
  strategy: ChildWorktreeMergeStrategy
  requireCleanChild: boolean
  requireCleanParent: boolean
  requireVerificationPass: boolean
  archiveChildAfterMerge: boolean
}

export const DEFAULT_CHILD_WORKTREE_AUTO_MERGE_RULE: Readonly<ChildWorktreeAutoMergeRule> = {
  enabled: false,
  strategy: 'merge',
  requireCleanChild: true,
  requireCleanParent: true,
  requireVerificationPass: true,
  archiveChildAfterMerge: false
}

export type WorkspaceInReviewTransitionInput = {
  currentStatus: WorkspaceStatus | undefined
  turnEndedCleanly: boolean
  otherAgentsActiveInWorkspace: boolean
  hasWorkspaceChanges: boolean
}

/** Move a workspace to `in-review` only after a clean turn with changes and no remaining active agents. */
export function shouldTransitionWorkspaceToInReview(
  input: WorkspaceInReviewTransitionInput
): boolean {
  if (!input.turnEndedCleanly) {
    return false
  }
  if (input.otherAgentsActiveInWorkspace) {
    return false
  }
  if (!input.hasWorkspaceChanges) {
    return false
  }
  if (input.currentStatus === 'completed' || input.currentStatus === 'in-review') {
    return false
  }
  return true
}

export type ChildAutoMergeGateInput = {
  rule: ChildWorktreeAutoMergeRule
  preflight: ChildWorktreeMergePreflightResult
  parentAgentActive: boolean
  childAgentActive: boolean
  verificationStatus: 'passed' | 'failed' | 'not-run'
  hostSupportsChildMerge: boolean
}

export type ChildAutoMergeGateDecision =
  | { allow: true }
  | { allow: false; blockedReasons: ChildMergeBlockReason[] }

/** Deterministic host/store gate: every requirement must pass before automatic merge may execute. */
export function evaluateChildWorktreeAutoMergeGate(
  input: ChildAutoMergeGateInput
): ChildAutoMergeGateDecision {
  const blocked: ChildMergeBlockReason[] = []
  if (!input.rule.enabled) {
    blocked.push('auto-merge-disabled')
  }
  if (!input.hostSupportsChildMerge) {
    blocked.push('host-unsupported')
  }
  if (input.childAgentActive) {
    blocked.push('child-agent-active')
  }
  if (input.parentAgentActive) {
    blocked.push('parent-agent-active')
  }
  if (input.preflight.conflictInProgress) {
    blocked.push('conflict-in-progress')
  }
  if (input.rule.requireCleanChild && input.preflight.childDirty) {
    blocked.push('child-dirty')
  }
  if (input.rule.requireCleanParent && input.preflight.parentDirty) {
    blocked.push('parent-dirty')
  }
  if (input.preflight.commitsAhead <= 0) {
    blocked.push('no-commits-to-merge')
  }
  if (input.rule.requireVerificationPass) {
    if (input.verificationStatus === 'failed') {
      blocked.push('verification-failed')
    } else if (input.verificationStatus === 'not-run') {
      blocked.push('verification-missing')
    }
  }
  for (const reason of input.preflight.blockedReasons) {
    if (!blocked.includes(reason)) {
      blocked.push(reason)
    }
  }
  if (blocked.length > 0) {
    return { allow: false, blockedReasons: blocked }
  }
  return { allow: true }
}

export function formatChildMergeBlockReason(reason: ChildMergeBlockReason): string {
  switch (reason) {
    case 'auto-merge-disabled':
      return '未开启自动合并规则'
    case 'child-dirty':
      return '子工作区存在未提交改动'
    case 'parent-dirty':
      return '父工作区存在未提交改动'
    case 'parent-agent-active':
      return '父工作区仍有运行中的智能体'
    case 'child-agent-active':
      return '子工作区仍有运行中的智能体'
    case 'conflict-in-progress':
      return '工作区存在未完成的合并或变基冲突'
    case 'merge-conflict':
      return '合并会产生代码冲突，需人工处理'
    case 'verification-failed':
      return '验证测试未通过'
    case 'verification-missing':
      return '缺少通过的验证测试结果'
    case 'no-commits-to-merge':
      return '子工作区相对父工作区没有新提交'
    case 'same-worktree':
      return '子工作区与父工作区路径相同'
    case 'missing-branch-ref':
      return '缺少有效的分支或提交引用'
    case 'host-unsupported':
      return '当前远程主机版本不支持子工作区本地合并'
  }
}
