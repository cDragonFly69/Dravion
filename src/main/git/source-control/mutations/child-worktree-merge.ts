import path from 'node:path'
import {
  type GitRuntimeOptions,
  gitOptionsForWorktree
} from '../../command-runner/git-runtime-options'
import { gitExecFileAsync } from '../../command-runner/git-exec-file'
import { detectConflictOperation } from './git-conflict-operation'
import { invalidateGitReadCaches } from '../git-read-cache-invalidation'
import type {
  ChildMergeBlockReason,
  ChildWorktreeMergePreflightResult,
  ChildWorktreeMergeResult,
  ChildWorktreeMergeStrategy
} from '../../../../shared/workspace/review/child-worktree-merge-types'

async function readBranchAndHead(
  worktreePath: string,
  options: GitRuntimeOptions
): Promise<{ branch: string | null; head: string | null }> {
  const gitOpts = gitOptionsForWorktree(worktreePath, options)
  try {
    const [{ stdout: headOut }, { stdout: refOut }] = await Promise.all([
      gitExecFileAsync(['rev-parse', 'HEAD'], gitOpts),
      gitExecFileAsync(['rev-parse', '--abbrev-ref', 'HEAD'], gitOpts)
    ])
    const head = headOut.trim() || null
    const rawBranch = refOut.trim()
    const branch = rawBranch && rawBranch !== 'HEAD' ? rawBranch : null
    return { branch, head }
  } catch {
    return { branch: null, head: null }
  }
}

async function isWorktreeDirty(worktreePath: string, options: GitRuntimeOptions): Promise<boolean> {
  const { stdout } = await gitExecFileAsync(
    ['status', '--porcelain'],
    gitOptionsForWorktree(worktreePath, options)
  )
  return stdout.trim().length > 0
}

async function countCommitsAhead(
  parentWorktreePath: string,
  parentHead: string,
  childHead: string,
  options: GitRuntimeOptions
): Promise<number> {
  try {
    const { stdout } = await gitExecFileAsync(
      ['rev-list', '--count', `${parentHead}..${childHead}`],
      gitOptionsForWorktree(parentWorktreePath, options)
    )
    const count = Number.parseInt(stdout.trim(), 10)
    return Number.isFinite(count) ? count : 0
  } catch {
    return 0
  }
}

async function listConflictedFiles(
  worktreePath: string,
  options: GitRuntimeOptions
): Promise<string[]> {
  try {
    const { stdout } = await gitExecFileAsync(
      ['diff', '--name-only', '--diff-filter=U'],
      gitOptionsForWorktree(worktreePath, options)
    )
    return stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
  } catch {
    return []
  }
}

function readGitErrorText(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    const record = error as Record<string, unknown>
    for (const key of ['stderr', 'stdout', 'message']) {
      const value = record[key]
      if (typeof value === 'string' && value.trim().length > 0) {
        return value.trim()
      }
    }
  }
  return error instanceof Error ? error.message : 'Git merge failed'
}

/** Inspect whether a child worktree can cleanly merge back into its parent worktree. */
export async function inspectChildWorktreeMerge(args: {
  parentWorktreePath: string
  childWorktreePath: string
  options?: GitRuntimeOptions
}): Promise<ChildWorktreeMergePreflightResult> {
  const options = args.options ?? {}
  const blockedReasons: ChildMergeBlockReason[] = []

  if (path.resolve(args.parentWorktreePath) === path.resolve(args.childWorktreePath)) {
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
      blockedReasons: ['same-worktree']
    }
  }

  const [parentRef, childRef, parentDirty, childDirty, parentConflict, childConflict] =
    await Promise.all([
      readBranchAndHead(args.parentWorktreePath, options),
      readBranchAndHead(args.childWorktreePath, options),
      isWorktreeDirty(args.parentWorktreePath, options),
      isWorktreeDirty(args.childWorktreePath, options),
      detectConflictOperation(args.parentWorktreePath, options),
      detectConflictOperation(args.childWorktreePath, options)
    ])

  const conflictInProgress = parentConflict !== 'unknown' || childConflict !== 'unknown'
  if (conflictInProgress) {
    blockedReasons.push('conflict-in-progress')
  }
  if (!parentRef.head || !childRef.head) {
    blockedReasons.push('missing-branch-ref')
  }
  if (childDirty) {
    blockedReasons.push('child-dirty')
  }
  if (parentDirty) {
    blockedReasons.push('parent-dirty')
  }

  const commitsAhead =
    parentRef.head && childRef.head
      ? await countCommitsAhead(args.parentWorktreePath, parentRef.head, childRef.head, options)
      : 0

  return {
    ok: blockedReasons.length === 0,
    childBranch: childRef.branch,
    parentBranch: parentRef.branch,
    childHead: childRef.head,
    parentHead: parentRef.head,
    commitsAhead,
    childDirty,
    parentDirty,
    conflictInProgress,
    blockedReasons
  }
}

/** Merge a verified child worktree branch/HEAD into its parent worktree safely using Git 2.25+ commands. */
export async function mergeChildWorktreeIntoParent(args: {
  parentWorktreePath: string
  childWorktreePath: string
  strategy?: ChildWorktreeMergeStrategy
  abortOnConflict?: boolean
  commitMessage?: string
  options?: GitRuntimeOptions
}): Promise<ChildWorktreeMergeResult> {
  const strategy: ChildWorktreeMergeStrategy = args.strategy ?? 'merge'
  const options = args.options ?? {}
  const preflight = await inspectChildWorktreeMerge({
    parentWorktreePath: args.parentWorktreePath,
    childWorktreePath: args.childWorktreePath,
    options
  })

  if (!preflight.ok) {
    return {
      ok: false,
      blockedReasons: preflight.blockedReasons,
      error: `Cannot merge child worktree: ${preflight.blockedReasons.join(', ')}`
    }
  }

  if (preflight.commitsAhead <= 0 && preflight.parentHead) {
    return {
      ok: true,
      mergedCommit: preflight.parentHead,
      strategy,
      alreadyUpToDate: true
    }
  }

  const targetRef = preflight.childBranch ?? preflight.childHead
  if (!targetRef) {
    return {
      ok: false,
      blockedReasons: ['missing-branch-ref'],
      error: 'Child worktree has no commit to merge.'
    }
  }

  const parentGitOpts = gitOptionsForWorktree(args.parentWorktreePath, options)
  invalidateGitReadCaches()
  try {
    if (strategy === 'ff-only') {
      await gitExecFileAsync(['merge', '--ff-only', targetRef], parentGitOpts)
    } else if (strategy === 'squash') {
      await gitExecFileAsync(['merge', '--squash', targetRef], parentGitOpts)
      const message =
        args.commitMessage?.trim() ||
        `Merge child workspace ${preflight.childBranch ?? targetRef.slice(0, 8)}`
      await gitExecFileAsync(['commit', '-m', message], parentGitOpts)
    } else {
      await gitExecFileAsync(['merge', '--no-edit', targetRef], parentGitOpts)
    }

    const { stdout: newHead } = await gitExecFileAsync(['rev-parse', 'HEAD'], parentGitOpts)
    return {
      ok: true,
      mergedCommit: newHead.trim(),
      strategy
    }
  } catch (error) {
    const conflictedFiles = await listConflictedFiles(args.parentWorktreePath, options)
    const mergeConflict = conflictedFiles.length > 0
    if (mergeConflict && args.abortOnConflict) {
      try {
        await gitExecFileAsync(
          strategy === 'squash' ? ['reset', '--merge'] : ['merge', '--abort'],
          parentGitOpts
        )
      } catch {
        // Best-effort abort; parent conflict state remains observable through detectConflictOperation.
      }
    }
    return {
      ok: false,
      ...(mergeConflict
        ? {
            conflicted: true,
            conflictedFiles,
            blockedReasons: ['merge-conflict' as const]
          }
        : {}),
      error: readGitErrorText(error)
    }
  } finally {
    invalidateGitReadCaches()
  }
}
