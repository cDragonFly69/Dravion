import type { HostSectionRow } from '../../../../../../shared/sidebar-list/hosts/host-section-rows'
import type { Worktree } from '../../../../../../shared/worktree/types'
import type { WorktreeLineage } from '../../../../../../shared/worktree/lineage-types'

export type SidebarActivityFocusMode = 'all' | 'unread' | 'active'

const ACTIVE_AGENT_STATES = new Set([
  'working',
  'monitoring',
  'waiting',
  'blocked',
  'permission',
  'failed',
  'unconfirmed'
])

export type WorktreeAgentActivitySummary = {
  state: string
  hasError?: boolean
}

export function isWorktreeUnread(args: {
  worktree: Pick<Worktree, 'id' | 'isUnread'>
  hasUnreadAgentCompletion?: boolean
}): boolean {
  return Boolean(args.worktree.isUnread || args.hasUnreadAgentCompletion)
}

export function isWorktreeActive(args: {
  agents: readonly WorktreeAgentActivitySummary[]
}): boolean {
  return args.agents.some(
    (agent) => ACTIVE_AGENT_STATES.has(agent.state) || agent.hasError === true
  )
}

export function isWorktreeActiveOrNeedsReview(args: {
  worktree: Pick<Worktree, 'id' | 'isUnread'>
  agents: readonly WorktreeAgentActivitySummary[]
  lineageById: Readonly<Record<string, WorktreeLineage | undefined>>
}): boolean {
  const { worktree, agents, lineageById } = args
  if (worktree.isUnread) {
    return true
  }
  if (isWorktreeActive({ agents })) {
    return true
  }
  const lineage = lineageById[worktree.id]
  if (lineage && agents.length > 0) {
    return true
  }
  return false
}

/** Count unread worktrees per section key for project header badges. */
export function countUnreadBySectionKey(
  rows: readonly HostSectionRow[],
  unreadWorktreeIds: ReadonlySet<string>
): ReadonlyMap<string, number> {
  const counts = new Map<string, number>()
  for (const row of rows) {
    if (row.type === 'item' && unreadWorktreeIds.has(row.worktree.id)) {
      counts.set(row.sectionKey, (counts.get(row.sectionKey) ?? 0) + 1)
    }
  }
  return counts
}

/** Keep only matching worktree rows and prune headers whose section has no remaining worktrees. */
export function filterSectionRowsForActivityFocus(
  rows: readonly HostSectionRow[],
  matchingWorktreeIds: ReadonlySet<string>
): HostSectionRow[] {
  const result: HostSectionRow[] = []
  let pendingHeaders: HostSectionRow[] = []

  for (const row of rows) {
    if (row.type === 'header' || row.type === 'host-header') {
      pendingHeaders =
        row.type === 'host-header'
          ? [row]
          : [...pendingHeaders.filter((item) => item.type === 'host-header'), row]
      continue
    }
    if (row.type === 'item') {
      if (matchingWorktreeIds.has(row.worktree.id)) {
        if (pendingHeaders.length > 0) {
          result.push(...pendingHeaders)
          pendingHeaders = []
        }
        result.push(row)
      }
      continue
    }
    if (row.type === 'pending-creation') {
      if (pendingHeaders.length > 0) {
        result.push(...pendingHeaders)
        pendingHeaders = []
      }
      result.push(row)
    }
  }

  return result
}
