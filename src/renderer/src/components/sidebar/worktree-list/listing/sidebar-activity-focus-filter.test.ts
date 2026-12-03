import { describe, expect, it } from 'vitest'
import type { HostSectionRow } from '../../../../../../shared/sidebar-list/hosts/host-section-rows'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import {
  countUnreadBySectionKey,
  filterSectionRowsForActivityFocus,
  isWorktreeActive,
  isWorktreeActiveOrNeedsReview,
  isWorktreeUnread
} from './sidebar-activity-focus-filter'

function makeWorktreeRow(id: string): HostSectionRow {
  return {
    type: 'item',
    rowKey: `wt:${id}`,
    sectionKey: 'repo',
    worktree: makeWorktree({ id, repoId: 'repo' }),
    repo: undefined,
    depth: 0,
    groupDepth: 0,
    isLastLineageChild: true,
    lineageChildCount: 0
  }
}

function makeHeaderRow(key: string): HostSectionRow {
  return {
    type: 'header',
    key,
    label: key,
    count: 1,
    icon: { kind: 'project' }
  }
}

describe('sidebar-activity-focus-filter', () => {
  it('flags active, waiting, error, unread, and review-ready child worktrees', () => {
    expect(
      isWorktreeActiveOrNeedsReview({
        worktree: { id: 'w1', isUnread: false },
        agents: [{ state: 'working' }],
        lineageById: {}
      })
    ).toBe(true)
    expect(
      isWorktreeActiveOrNeedsReview({
        worktree: { id: 'w2', isUnread: true },
        agents: [],
        lineageById: {}
      })
    ).toBe(true)
    expect(
      isWorktreeActiveOrNeedsReview({
        worktree: { id: 'w3', isUnread: false },
        agents: [{ state: 'done' }],
        lineageById: {
          w3: {
            parentWorktreeId: 'w1',
            createdAt: 1,
            parentBranch: 'main'
          } as never
        }
      })
    ).toBe(true)
    expect(
      isWorktreeActiveOrNeedsReview({
        worktree: { id: 'w4', isUnread: false },
        agents: [{ state: 'done' }],
        lineageById: {}
      })
    ).toBe(false)
  })

  it('prunes project headers that have no matching worktree rows', () => {
    const rows: HostSectionRow[] = [
      makeHeaderRow('repo:a'),
      makeWorktreeRow('w-idle'),
      makeHeaderRow('repo:b'),
      makeWorktreeRow('w-active'),
      makeWorktreeRow('w-idle-2')
    ]
    const filtered = filterSectionRowsForActivityFocus(rows, new Set(['w-active']))
    expect(filtered.map((row) => (row.type === 'item' ? row.rowKey : row.key))).toEqual([
      'repo:b',
      'wt:w-active'
    ])
  })

  it('separates unread and active filters and counts unread worktrees per section', () => {
    expect(isWorktreeUnread({ worktree: { id: 'w1', isUnread: true } })).toBe(true)
    expect(
      isWorktreeUnread({ worktree: { id: 'w2', isUnread: false }, hasUnreadAgentCompletion: true })
    ).toBe(true)
    expect(isWorktreeActive({ agents: [{ state: 'working' }] })).toBe(true)
    expect(isWorktreeActive({ agents: [{ state: 'done' }] })).toBe(false)

    const rows: HostSectionRow[] = [
      makeHeaderRow('repo'),
      makeWorktreeRow('w1'),
      makeWorktreeRow('w2')
    ]
    const counts = countUnreadBySectionKey(rows, new Set(['w1', 'w2']))
    expect(counts.get('repo')).toBe(2)
  })
})
