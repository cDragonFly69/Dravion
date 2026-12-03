import { describe, expect, it } from 'vitest'
import {
  DEFAULT_CHILD_WORKTREE_AUTO_MERGE_RULE,
  evaluateChildWorktreeAutoMergeGate,
  shouldTransitionWorkspaceToInReview,
  type ChildWorktreeMergePreflightResult
} from './child-worktree-merge-types'

function cleanPreflight(
  overrides: Partial<ChildWorktreeMergePreflightResult> = {}
): ChildWorktreeMergePreflightResult {
  return {
    ok: true,
    childBranch: 'feat/alt-solution',
    parentBranch: 'feat/main-task',
    childHead: 'aaaa1111',
    parentHead: 'bbbb2222',
    commitsAhead: 2,
    childDirty: false,
    parentDirty: false,
    conflictInProgress: false,
    blockedReasons: [],
    ...overrides
  }
}

describe('workspace review transition and child auto-merge gate invariants', () => {
  it('transitions to in-review only after a clean turn with changes and no other active agents', () => {
    expect(
      shouldTransitionWorkspaceToInReview({
        currentStatus: 'in-progress',
        turnEndedCleanly: true,
        otherAgentsActiveInWorkspace: false,
        hasWorkspaceChanges: true
      })
    ).toBe(true)

    // Never overwrite manually completed workspaces.
    expect(
      shouldTransitionWorkspaceToInReview({
        currentStatus: 'completed',
        turnEndedCleanly: true,
        otherAgentsActiveInWorkspace: false,
        hasWorkspaceChanges: true
      })
    ).toBe(false)

    // Never mark errored/cancelled runs, active co-worker sessions, or no-op runs as ready for review.
    expect(
      shouldTransitionWorkspaceToInReview({
        currentStatus: 'in-progress',
        turnEndedCleanly: false,
        otherAgentsActiveInWorkspace: false,
        hasWorkspaceChanges: true
      })
    ).toBe(false)

    expect(
      shouldTransitionWorkspaceToInReview({
        currentStatus: 'in-progress',
        turnEndedCleanly: true,
        otherAgentsActiveInWorkspace: true,
        hasWorkspaceChanges: true
      })
    ).toBe(false)

    expect(
      shouldTransitionWorkspaceToInReview({
        currentStatus: 'in-progress',
        turnEndedCleanly: true,
        otherAgentsActiveInWorkspace: false,
        hasWorkspaceChanges: false
      })
    ).toBe(false)
  })

  it('blocks auto-merge by default and checks every deterministic gate before allowing merge', () => {
    // Default rule is strictly opt-in.
    const defaultDecision = evaluateChildWorktreeAutoMergeGate({
      rule: DEFAULT_CHILD_WORKTREE_AUTO_MERGE_RULE,
      preflight: cleanPreflight(),
      parentAgentActive: false,
      childAgentActive: false,
      verificationStatus: 'passed',
      hostSupportsChildMerge: true
    })
    expect(defaultDecision).toEqual({
      allow: false,
      blockedReasons: ['auto-merge-disabled']
    })

    const enabledRule = { ...DEFAULT_CHILD_WORKTREE_AUTO_MERGE_RULE, enabled: true }

    // All gates passing permits automatic merge.
    expect(
      evaluateChildWorktreeAutoMergeGate({
        rule: enabledRule,
        preflight: cleanPreflight(),
        parentAgentActive: false,
        childAgentActive: false,
        verificationStatus: 'passed',
        hostSupportsChildMerge: true
      })
    ).toEqual({ allow: true })

    // Dirty parent, active parent agent, failed verification, and unsupported host all block explicitly.
    const blocked = evaluateChildWorktreeAutoMergeGate({
      rule: enabledRule,
      preflight: cleanPreflight({ parentDirty: true, childDirty: true }),
      parentAgentActive: true,
      childAgentActive: false,
      verificationStatus: 'failed',
      hostSupportsChildMerge: false
    })
    expect(blocked.allow).toBe(false)
    if (!blocked.allow) {
      expect(blocked.blockedReasons).toEqual(
        expect.arrayContaining([
          'host-unsupported',
          'parent-agent-active',
          'child-dirty',
          'parent-dirty',
          'verification-failed'
        ])
      )
    }
  })
})
