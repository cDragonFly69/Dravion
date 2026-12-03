import { describe, expect, it } from 'vitest'
import {
  createInitialDraftAgentMaterializationState,
  deriveDraftWorkspaceSlugFromMessage,
  resolveAvailableAgentLaunchCodeModes,
  resolveChildWorkspaceBaseBranch,
  resolveDefaultAgentLaunchCodeMode,
  transitionDraftAgentMaterialization,
  validateChildWorkspaceParent
} from './agent-launch-code-mode'

describe('agent-launch-code-mode invariants', () => {
  it('filters Git-only child worktree mode out for non-Git folder workspaces', () => {
    const folderModes = resolveAvailableAgentLaunchCodeModes({
      repoIsGit: false,
      hasActiveWorktree: true,
      hasJoinableWorktree: true,
      hasParentWorktreeCandidate: true
    })
    expect(folderModes).toEqual(['current-workspace', 'new-independent-task', 'join-workspace'])
    expect(
      resolveDefaultAgentLaunchCodeMode('workspace-child-branch', {
        repoIsGit: false,
        hasActiveWorktree: false,
        hasJoinableWorktree: false,
        hasParentWorktreeCandidate: true
      })
    ).toBe('new-independent-task')
  })

  it('picks trigger-appropriate defaults when available and clamps when active workspace is absent', () => {
    const gitWithActive = {
      repoIsGit: true,
      hasActiveWorktree: true,
      hasJoinableWorktree: true,
      hasParentWorktreeCandidate: true
    }
    expect(resolveDefaultAgentLaunchCodeMode('sidebar-project-header', gitWithActive)).toBe(
      'new-independent-task'
    )
    expect(resolveDefaultAgentLaunchCodeMode('active-workspace', gitWithActive)).toBe(
      'current-workspace'
    )
    expect(resolveDefaultAgentLaunchCodeMode('workspace-collaborator', gitWithActive)).toBe(
      'join-workspace'
    )
    expect(resolveDefaultAgentLaunchCodeMode('workspace-child-branch', gitWithActive)).toBe(
      'new-child-workspace'
    )

    expect(
      resolveDefaultAgentLaunchCodeMode('active-workspace', {
        repoIsGit: true,
        hasActiveWorktree: false,
        hasJoinableWorktree: false,
        hasParentWorktreeCandidate: false
      })
    ).toBe('new-independent-task')
  })

  it('validates child workspace parent lineage across host, repo, archive, and git ref boundaries', () => {
    expect(
      validateChildWorkspaceParent({
        childRepoId: 'repo-a',
        childHostId: 'local',
        parent: {
          id: 'wt-1',
          repoId: 'repo-a',
          hostId: 'local',
          branch: 'refs/heads/feat/login',
          head: 'abc1234'
        }
      })
    ).toEqual({ ok: true, baseBranch: 'feat/login', compareBaseRef: 'feat/login' })

    expect(
      validateChildWorkspaceParent({
        childRepoId: 'repo-a',
        childHostId: 'local',
        parent: {
          id: 'wt-2',
          repoId: 'repo-a',
          hostId: 'runtime:remote-1',
          branch: 'refs/heads/feat/login'
        }
      })
    ).toEqual({ ok: false, reason: 'host-mismatch' })

    expect(
      validateChildWorkspaceParent({
        childRepoId: 'repo-a',
        childHostId: 'local',
        parent: {
          id: 'wt-3',
          repoId: 'repo-b',
          hostId: 'local',
          branch: 'refs/heads/main'
        }
      })
    ).toEqual({ ok: false, reason: 'repo-mismatch' })

    expect(
      validateChildWorkspaceParent({
        childRepoId: 'repo-a',
        childHostId: 'local',
        parent: {
          id: 'wt-4',
          repoId: 'repo-a',
          hostId: 'local',
          branch: 'refs/heads/main',
          isArchived: true
        }
      })
    ).toEqual({ ok: false, reason: 'archived' })

    expect(resolveChildWorkspaceBaseBranch({ branch: null, head: 'deadbeef' })).toEqual({
      baseBranch: 'deadbeef',
      compareBaseRef: 'deadbeef'
    })
  })

  it('enforces single-flight materialization, zero-side-effect dismiss, and safe failure recovery', () => {
    const initial = createInitialDraftAgentMaterializationState('new-independent-task')

    // Dismissing an untouched draft must never require Git cleanup.
    const untouchedDismiss = transitionDraftAgentMaterialization(initial, { type: 'DISMISS' })
    expect(untouchedDismiss.accepted).toBe(true)
    if (untouchedDismiss.accepted) {
      expect(untouchedDismiss.effect).toBe('dismiss-without-git-cleanup')
    }

    // First send transitions into single-flight materializing.
    const firstSend = transitionDraftAgentMaterialization(initial, { type: 'SEND_FIRST_MESSAGE' })
    expect(firstSend.accepted).toBe(true)
    if (!firstSend.accepted) {
      throw new Error('Expected first send to be accepted')
    }
    expect(firstSend.effect).toBe('start-worktree-materialization')
    expect(firstSend.next.status).toBe('materializing')
    expect(firstSend.next.materializationAttempts).toBe(1)

    // Duplicate send while materializing is rejected so two worktrees are never created.
    const duplicateSend = transitionDraftAgentMaterialization(firstSend.next, {
      type: 'SEND_FIRST_MESSAGE'
    })
    expect(duplicateSend.accepted).toBe(false)
    if (!duplicateSend.accepted) {
      expect(duplicateSend.rejectionReason).toBe('already-materializing')
    }

    // Failure preserves attempt count and allows either retry or returning to draft to edit config.
    const failed = transitionDraftAgentMaterialization(firstSend.next, {
      type: 'MATERIALIZATION_FAILED',
      error: 'branch already exists'
    })
    expect(failed.accepted).toBe(true)
    if (!failed.accepted) {
      throw new Error('Expected failure transition to be accepted')
    }
    expect(failed.next.status).toBe('failed')
    expect(failed.next.lastError).toBe('branch already exists')

    const retried = transitionDraftAgentMaterialization(failed.next, {
      type: 'RETRY_MATERIALIZATION'
    })
    expect(retried.accepted).toBe(true)
    if (!retried.accepted) {
      throw new Error('Expected retry transition to be accepted')
    }
    expect(retried.next.status).toBe('materializing')
    expect(retried.next.materializationAttempts).toBe(2)

    const handedOff = transitionDraftAgentMaterialization(retried.next, {
      type: 'WORKTREE_HANDED_OFF'
    })
    expect(handedOff.accepted).toBe(true)
    if (!handedOff.accepted) {
      throw new Error('Expected handoff transition to be accepted')
    }
    expect(handedOff.next.status).toBe('handed-off')

    // Existing workspace modes skip worktree creation on send.
    const joinState = createInitialDraftAgentMaterializationState('join-workspace')
    const joinSend = transitionDraftAgentMaterialization(joinState, { type: 'SEND_FIRST_MESSAGE' })
    expect(joinSend.accepted).toBe(true)
    if (joinSend.accepted) {
      expect(joinSend.effect).toBe('open-existing-workspace-session')
      expect(joinSend.next.materializationAttempts).toBe(0)
    }
  })

  it('derives Git-safe workspace slugs and falls back cleanly for non-ASCII or unsafe messages', () => {
    expect(
      deriveDraftWorkspaceSlugFromMessage('Fix ../../etc/passwd & branch ref!!', 'fox-12')
    ).toEqual({
      name: 'fix-etc-passwd-branch-ref',
      displayName: 'Fix ../../etc/passwd & branch ref!!',
      fromMessage: true
    })

    expect(deriveDraftWorkspaceSlugFromMessage('修复侧栏新建智能体入口', 'fox-12')).toEqual({
      name: 'fox-12',
      displayName: '修复侧栏新建智能体入口',
      fromMessage: false
    })

    expect(deriveDraftWorkspaceSlugFromMessage('HEAD', 'fox-12')).toEqual({
      name: 'fox-12',
      displayName: 'HEAD',
      fromMessage: false
    })
  })
})
