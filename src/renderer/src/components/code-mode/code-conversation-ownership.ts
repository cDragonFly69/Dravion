import type { AppState } from '@/store/types'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { isStructuredTab } from '../../../../shared/agent-session/view/structured-agent-session-tab'
import { workspaceTabById } from '@/lib/agent-session/tab-identity/structured-chat-tab-index'
import { structuredAgentSessionOwnerForTab } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { selectKnownWorktreeById } from '@/store/workspaces/selection/known-worktree-selection'
import {
  findAmbiguousWorktreeIds,
  getPaletteOwnershipWorktreeIds,
  isUnifiedTabOwnedByWorktree
} from '@/lib/workspace/ownership/unified-tab-host-ownership'
import type { CodeProjectSession } from './code-project-session'

type CodeWorkspace = Pick<CodeProjectSession, 'worktreeId' | 'executionHostId'>

export function isCodeConversationWorkspaceActive(
  state: AppState,
  session: CodeWorkspace
): boolean {
  return (
    state.activeView === 'terminal' &&
    state.activeWorktreeId === session.worktreeId &&
    state.activeWorkspaceExecutionHostId === session.executionHostId &&
    codeConversationRestoreTabIds(state, session)?.length === 0
  )
}

/** An empty plan is safe to dock; null requires choosing a conversation outside Code. */
export function codeConversationRestoreTabIds(
  state: AppState,
  session: CodeWorkspace
): string[] | null {
  const tabs = state.unifiedTabsByWorktree[session.worktreeId] ?? []
  const groups = state.groupsByWorktree[session.worktreeId] ?? []
  // Legacy panes can paint before the controller gives their selected tabs a group ownership check.
  if (
    groups.length === 0 &&
    (tabs.length > 0 ||
      (state.tabsByWorktree[session.worktreeId]?.length ?? 0) > 0 ||
      (state.browserTabsByWorktree[session.worktreeId]?.length ?? 0) > 0 ||
      state.openFiles.some((file) => file.worktreeId === session.worktreeId))
  ) {
    return null
  }
  const worktree = selectKnownWorktreeById(state, session.worktreeId, session.executionHostId)
  let ambiguousWorktreeIds: ReadonlySet<string> | undefined
  const belongsToCode = (tab: Tab): boolean => {
    if (tab.worktreeId !== session.worktreeId) {
      return false
    }
    if (isStructuredTab(tab)) {
      return structuredAgentSessionOwnerForTab(state, tab) === session.executionHostId
    }
    return Boolean(
      worktree &&
      isUnifiedTabOwnedByWorktree(
        tab,
        worktree,
        (ambiguousWorktreeIds ??= findAmbiguousWorktreeIds(getPaletteOwnershipWorktreeIds(state)))
      )
    )
  }
  const replacements: string[] = []
  // Every split group's selected pane is visible, including groups without keyboard focus.
  for (const group of groups) {
    const active = group.activeTabId ? workspaceTabById(tabs, group.activeTabId) : undefined
    if (!active || active.groupId !== group.id || belongsToCode(active)) {
      continue
    }
    const replacement = group.tabOrder
      .map((id) => workspaceTabById(tabs, id))
      .find(
        (tab) =>
          tab?.groupId === group.id && tab.contentType === active.contentType && belongsToCode(tab)
      )
    if (!replacement) {
      return null
    }
    replacements.push(replacement.id)
  }
  return replacements
}
