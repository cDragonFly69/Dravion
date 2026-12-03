import { useSyncExternalStore } from 'react'
import {
  DEFAULT_CHILD_WORKTREE_AUTO_MERGE_RULE,
  type ChildMergeBlockReason,
  type ChildWorktreeAutoMergeRule
} from '../../../../../shared/workspace/review/child-worktree-merge-types'

const STORAGE_KEY = 'tavro.childWorktreeAutoMergeRules.v1'

export type ChildWorktreeAutoMergeEvaluation = {
  blockedReasons: readonly ChildMergeBlockReason[]
  lastMergedCommit?: string
  lastError?: string
  updatedAt: number
}

type RulesStoreSnapshot = {
  rulesByScope: Readonly<Record<string, ChildWorktreeAutoMergeRule>>
  evaluationByWorktreeId: Readonly<Record<string, ChildWorktreeAutoMergeEvaluation>>
}

const listeners = new Set<() => void>()

function loadPersistedRules(): Record<string, ChildWorktreeAutoMergeRule> {
  if (typeof window === 'undefined' || !window.localStorage) {
    return {}
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return {}
    }
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') {
      return {}
    }
    const result: Record<string, ChildWorktreeAutoMergeRule> = {}
    for (const [scopeKey, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') {
        continue
      }
      const record = value as Partial<ChildWorktreeAutoMergeRule>
      result[scopeKey] = {
        enabled: record.enabled === true,
        strategy:
          record.strategy === 'ff-only' || record.strategy === 'squash' ? record.strategy : 'merge',
        requireCleanChild: record.requireCleanChild !== false,
        requireCleanParent: record.requireCleanParent !== false,
        requireVerificationPass: record.requireVerificationPass !== false,
        archiveChildAfterMerge: record.archiveChildAfterMerge === true
      }
    }
    return result
  } catch {
    return {}
  }
}

let snapshot: RulesStoreSnapshot = {
  rulesByScope: loadPersistedRules(),
  evaluationByWorktreeId: {}
}

function emitChange(): void {
  for (const listener of listeners) {
    listener()
  }
}

function persistRules(rules: Readonly<Record<string, ChildWorktreeAutoMergeRule>>): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rules))
  } catch {
    // Storage quota or private mode failures keep in-memory state intact without crashing UI.
  }
}

export function subscribeChildWorktreeAutoMerge(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getChildWorktreeAutoMergeRule(
  repoId: string,
  worktreeId?: string
): ChildWorktreeAutoMergeRule {
  if (worktreeId && snapshot.rulesByScope[`worktree:${worktreeId}`]) {
    return snapshot.rulesByScope[`worktree:${worktreeId}`]
  }
  if (snapshot.rulesByScope[`repo:${repoId}`]) {
    return snapshot.rulesByScope[`repo:${repoId}`]
  }
  return DEFAULT_CHILD_WORKTREE_AUTO_MERGE_RULE
}

export function setChildWorktreeAutoMergeRule(
  scopeKey: `repo:${string}` | `worktree:${string}`,
  patch: Partial<ChildWorktreeAutoMergeRule>
): ChildWorktreeAutoMergeRule {
  const existing = snapshot.rulesByScope[scopeKey] ?? DEFAULT_CHILD_WORKTREE_AUTO_MERGE_RULE
  const nextRule: ChildWorktreeAutoMergeRule = { ...existing, ...patch }
  const nextRules = { ...snapshot.rulesByScope, [scopeKey]: nextRule }
  snapshot = { ...snapshot, rulesByScope: nextRules }
  persistRules(nextRules)
  emitChange()
  return nextRule
}

export function recordChildWorktreeAutoMergeEvaluation(
  worktreeId: string,
  evaluation: Omit<ChildWorktreeAutoMergeEvaluation, 'updatedAt'>
): void {
  snapshot = {
    ...snapshot,
    evaluationByWorktreeId: {
      ...snapshot.evaluationByWorktreeId,
      [worktreeId]: { ...evaluation, updatedAt: Date.now() }
    }
  }
  emitChange()
}

export function getChildWorktreeAutoMergeEvaluation(
  worktreeId: string
): ChildWorktreeAutoMergeEvaluation | undefined {
  return snapshot.evaluationByWorktreeId[worktreeId]
}

export function useChildWorktreeAutoMergeRule(
  repoId: string,
  worktreeId?: string
): ChildWorktreeAutoMergeRule {
  return useSyncExternalStore(
    subscribeChildWorktreeAutoMerge,
    () => getChildWorktreeAutoMergeRule(repoId, worktreeId),
    () => DEFAULT_CHILD_WORKTREE_AUTO_MERGE_RULE
  )
}

export function useChildWorktreeAutoMergeEvaluation(
  worktreeId: string
): ChildWorktreeAutoMergeEvaluation | undefined {
  return useSyncExternalStore(
    subscribeChildWorktreeAutoMerge,
    () => getChildWorktreeAutoMergeEvaluation(worktreeId),
    () => undefined
  )
}
