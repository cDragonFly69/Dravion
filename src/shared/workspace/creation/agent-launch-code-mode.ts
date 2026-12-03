import type { ExecutionHostId } from '../../execution-host/execution-host'

/** How a newly launched agent session interacts with project code and Git worktrees. */
export type AgentLaunchCodeMode =
  | 'current-workspace'
  | 'new-independent-task'
  | 'join-workspace'
  | 'new-child-workspace'

export type AgentLaunchTriggerOrigin =
  | 'sidebar-project-header'
  | 'active-workspace'
  | 'workspace-collaborator'
  | 'workspace-child-branch'
  | 'command-palette'

export type DraftAgentMaterializationStatus = 'draft' | 'materializing' | 'handed-off' | 'failed'

export type AgentLaunchCodeModeAvailabilityInput = {
  repoIsGit: boolean
  hasActiveWorktree: boolean
  hasJoinableWorktree: boolean
  hasParentWorktreeCandidate: boolean
}

export type ParentWorktreeCandidateSummary = {
  id: string
  repoId: string
  hostId?: ExecutionHostId
  branch?: string | null
  head?: string | null
  isArchived?: boolean
  removing?: boolean
}

export type ParentWorktreeValidationResult =
  | { ok: true; baseBranch: string | undefined; compareBaseRef: string | undefined }
  | {
      ok: false
      reason: 'archived' | 'removing' | 'host-mismatch' | 'repo-mismatch' | 'missing-git-ref'
    }

export type DraftAgentMaterializationState = {
  status: DraftAgentMaterializationStatus
  codeMode: AgentLaunchCodeMode
  materializationAttempts: number
  lastError: string | null
}

export type DraftAgentMaterializationEvent =
  | { type: 'SEND_FIRST_MESSAGE' }
  | { type: 'WORKTREE_HANDED_OFF' }
  | { type: 'MATERIALIZATION_FAILED'; error: string }
  | { type: 'RETRY_MATERIALIZATION' }
  | { type: 'RETURN_TO_DRAFT' }
  | { type: 'CHANGE_CODE_MODE'; codeMode: AgentLaunchCodeMode }
  | { type: 'DISMISS' }

export type DraftAgentMaterializationTransition =
  | {
      accepted: true
      next: DraftAgentMaterializationState
      effect:
        | 'none'
        | 'start-worktree-materialization'
        | 'open-existing-workspace-session'
        | 'dismiss-without-git-cleanup'
        | 'dismiss-after-attempt'
    }
  | {
      accepted: false
      next: DraftAgentMaterializationState
      rejectionReason: 'already-materializing' | 'already-handed-off' | 'invalid-transition'
    }

export const ALL_AGENT_LAUNCH_CODE_MODES: readonly AgentLaunchCodeMode[] = [
  'current-workspace',
  'new-independent-task',
  'join-workspace',
  'new-child-workspace'
]

/** Modes that materialize a new worktree/folder workspace only on the first real send. */
export function agentLaunchCodeModeRequiresMaterialization(mode: AgentLaunchCodeMode): boolean {
  return mode === 'new-independent-task' || mode === 'new-child-workspace'
}

/** Filter the four code-use modes against repository kind and available workspace context. */
export function resolveAvailableAgentLaunchCodeModes(
  input: AgentLaunchCodeModeAvailabilityInput
): AgentLaunchCodeMode[] {
  const modes: AgentLaunchCodeMode[] = []
  if (input.hasActiveWorktree) {
    modes.push('current-workspace')
  }
  // Independent tasks materialize a git worktree for Git repos or a folder workspace for non-Git projects.
  modes.push('new-independent-task')
  if (input.hasJoinableWorktree) {
    modes.push('join-workspace')
  }
  if (input.repoIsGit && input.hasParentWorktreeCandidate) {
    modes.push('new-child-workspace')
  }
  return modes
}

/** Pick the most natural default code-use mode for the trigger surface, clamped to available modes. */
export function resolveDefaultAgentLaunchCodeMode(
  trigger: AgentLaunchTriggerOrigin,
  input: AgentLaunchCodeModeAvailabilityInput
): AgentLaunchCodeMode {
  const available = resolveAvailableAgentLaunchCodeModes(input)
  const preferred: AgentLaunchCodeMode =
    trigger === 'active-workspace'
      ? 'current-workspace'
      : trigger === 'workspace-collaborator'
        ? 'join-workspace'
        : trigger === 'workspace-child-branch'
          ? 'new-child-workspace'
          : 'new-independent-task'
  if (available.includes(preferred)) {
    return preferred
  }
  return available[0] ?? 'new-independent-task'
}

/** Strip refs/heads/ so worktree creation and diff compare use the parent's concrete branch or HEAD. */
export function resolveChildWorkspaceBaseBranch(
  parent: Pick<ParentWorktreeCandidateSummary, 'branch' | 'head'>
): { baseBranch: string | undefined; compareBaseRef: string | undefined } {
  const rawBranch = parent.branch?.trim()
  if (rawBranch) {
    const normalized = rawBranch.startsWith('refs/heads/')
      ? rawBranch.slice('refs/heads/'.length)
      : rawBranch
    if (normalized) {
      return { baseBranch: normalized, compareBaseRef: normalized }
    }
  }
  const head = parent.head?.trim()
  if (head) {
    return { baseBranch: head, compareBaseRef: head }
  }
  return { baseBranch: undefined, compareBaseRef: undefined }
}

/** Child solution worktrees must share repo and execution host with their parent so local merge stays valid. */
export function validateChildWorkspaceParent(args: {
  childRepoId: string
  childHostId: ExecutionHostId
  parent: ParentWorktreeCandidateSummary
}): ParentWorktreeValidationResult {
  const { childRepoId, childHostId, parent } = args
  if (parent.isArchived) {
    return { ok: false, reason: 'archived' }
  }
  if (parent.removing) {
    return { ok: false, reason: 'removing' }
  }
  if (parent.repoId !== childRepoId) {
    return { ok: false, reason: 'repo-mismatch' }
  }
  if ((parent.hostId ?? 'local') !== childHostId) {
    return { ok: false, reason: 'host-mismatch' }
  }
  const { baseBranch, compareBaseRef } = resolveChildWorkspaceBaseBranch(parent)
  if (!baseBranch) {
    return { ok: false, reason: 'missing-git-ref' }
  }
  return { ok: true, baseBranch, compareBaseRef }
}

export function createInitialDraftAgentMaterializationState(
  codeMode: AgentLaunchCodeMode
): DraftAgentMaterializationState {
  return {
    status: 'draft',
    codeMode,
    materializationAttempts: 0,
    lastError: null
  }
}

/** Single-flight state machine governing draft-to-worktree materialization and zero-side-effect dismiss. */
export function transitionDraftAgentMaterialization(
  current: DraftAgentMaterializationState,
  event: DraftAgentMaterializationEvent
): DraftAgentMaterializationTransition {
  if (event.type === 'CHANGE_CODE_MODE') {
    if (current.status === 'materializing') {
      return { accepted: false, next: current, rejectionReason: 'already-materializing' }
    }
    if (current.status === 'handed-off') {
      return { accepted: false, next: current, rejectionReason: 'already-handed-off' }
    }
    return {
      accepted: true,
      next: { ...current, codeMode: event.codeMode, status: 'draft', lastError: null },
      effect: 'none'
    }
  }

  if (event.type === 'SEND_FIRST_MESSAGE') {
    if (current.status === 'materializing') {
      return { accepted: false, next: current, rejectionReason: 'already-materializing' }
    }
    if (current.status === 'handed-off') {
      return { accepted: false, next: current, rejectionReason: 'already-handed-off' }
    }
    if (current.status !== 'draft') {
      return { accepted: false, next: current, rejectionReason: 'invalid-transition' }
    }
    if (!agentLaunchCodeModeRequiresMaterialization(current.codeMode)) {
      return {
        accepted: true,
        next: { ...current, status: 'handed-off', lastError: null },
        effect: 'open-existing-workspace-session'
      }
    }
    return {
      accepted: true,
      next: {
        ...current,
        status: 'materializing',
        materializationAttempts: current.materializationAttempts + 1,
        lastError: null
      },
      effect: 'start-worktree-materialization'
    }
  }

  if (event.type === 'WORKTREE_HANDED_OFF') {
    if (current.status !== 'materializing') {
      return { accepted: false, next: current, rejectionReason: 'invalid-transition' }
    }
    return {
      accepted: true,
      next: { ...current, status: 'handed-off', lastError: null },
      effect: 'none'
    }
  }

  if (event.type === 'MATERIALIZATION_FAILED') {
    if (current.status !== 'materializing') {
      return { accepted: false, next: current, rejectionReason: 'invalid-transition' }
    }
    return {
      accepted: true,
      next: { ...current, status: 'failed', lastError: event.error },
      effect: 'none'
    }
  }

  if (event.type === 'RETRY_MATERIALIZATION') {
    if (current.status !== 'failed') {
      return { accepted: false, next: current, rejectionReason: 'invalid-transition' }
    }
    return {
      accepted: true,
      next: {
        ...current,
        status: 'materializing',
        materializationAttempts: current.materializationAttempts + 1,
        lastError: null
      },
      effect: 'start-worktree-materialization'
    }
  }

  if (event.type === 'RETURN_TO_DRAFT') {
    if (current.status !== 'failed') {
      return { accepted: false, next: current, rejectionReason: 'invalid-transition' }
    }
    return {
      accepted: true,
      next: { ...current, status: 'draft', lastError: null },
      effect: 'none'
    }
  }

  if (event.type === 'DISMISS') {
    if (current.status === 'handed-off') {
      return { accepted: false, next: current, rejectionReason: 'already-handed-off' }
    }
    return {
      accepted: true,
      next: current,
      effect:
        current.materializationAttempts === 0
          ? 'dismiss-without-git-cleanup'
          : 'dismiss-after-attempt'
    }
  }

  return { accepted: false, next: current, rejectionReason: 'invalid-transition' }
}

const MAX_DERIVED_SLUG_LENGTH = 40

/** Derive a Git-safe ASCII workspace/branch slug from the first user message when no custom name was typed. */
export function deriveDraftWorkspaceSlugFromMessage(
  message: string,
  fallbackSlug: string
): { name: string; displayName: string; fromMessage: boolean } {
  const firstLine = message
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0)

  if (!firstLine) {
    return { name: fallbackSlug, displayName: fallbackSlug, fromMessage: false }
  }

  const displayName = firstLine.length > 48 ? `${firstLine.slice(0, 48).trimEnd()}…` : firstLine
  const asciiSlug = firstLine
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, MAX_DERIVED_SLUG_LENGTH)
    .replace(/-+$/g, '')

  // Guard against Git ref-invalid edge cases and empty non-ASCII prompts.
  if (!asciiSlug || asciiSlug === 'head' || asciiSlug.endsWith('.lock')) {
    return { name: fallbackSlug, displayName, fromMessage: false }
  }

  return { name: asciiSlug, displayName, fromMessage: true }
}
