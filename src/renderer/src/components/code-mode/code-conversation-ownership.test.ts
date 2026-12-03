import { expect, it } from 'vitest'
import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import { makeStructuredChatTab, makeTabGroup } from '@/store/slices/tabs/tab-group.test-fixture'
import { tabActivationPatch } from '@/store/slices/tabs/tabs-focus-actions'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import {
  codeConversationRestoreTabIds,
  isCodeConversationWorkspaceActive
} from './code-conversation-ownership'

it('requires every split conversation to belong to Code and restores only existing matching tabs', () => {
  const worktreeId = 'repo::/workspace/app'
  const session = { worktreeId, executionHostId: 'local' as const }
  const localLeft = makeStructuredChatTab({
    id: 'local-left',
    entityId: 'local-left-session',
    worktreeId,
    groupId: 'left',
    executionHostId: 'local'
  })
  const remoteRight = makeStructuredChatTab({
    id: 'remote-right',
    entityId: 'remote-right-session',
    worktreeId,
    groupId: 'right',
    executionHostId: 'runtime:remote'
  })
  const localRight = makeStructuredChatTab({
    id: 'local-right',
    entityId: 'local-right-session',
    worktreeId,
    groupId: 'right',
    executionHostId: 'local'
  })
  const state: AppState = {
    ...useAppStore.getInitialState(),
    activeView: 'terminal',
    activeWorktreeId: worktreeId,
    activeWorkspaceExecutionHostId: 'local',
    worktreesByRepo: {
      repo: [
        makeWorktree({ id: worktreeId, repoId: 'repo', path: '/workspace/app', hostId: 'local' }),
        makeWorktree({
          id: worktreeId,
          repoId: 'repo',
          path: '/workspace/app',
          hostId: 'runtime:remote'
        })
      ]
    },
    unifiedTabsByWorktree: { [worktreeId]: [localLeft, remoteRight, localRight] },
    groupsByWorktree: {
      [worktreeId]: [
        makeTabGroup({
          id: 'left',
          worktreeId,
          activeTabId: 'local-left',
          tabOrder: ['local-left']
        }),
        makeTabGroup({
          id: 'right',
          worktreeId,
          activeTabId: 'remote-right',
          tabOrder: ['remote-right', 'local-right']
        })
      ]
    },
    activeGroupIdByWorktree: { [worktreeId]: 'left' },
    layoutByWorktree: {
      [worktreeId]: {
        type: 'split',
        direction: 'horizontal',
        first: { type: 'leaf', groupId: 'left' },
        second: { type: 'leaf', groupId: 'right' }
      }
    }
  }

  expect(isCodeConversationWorkspaceActive(state, session)).toBe(false)
  expect(codeConversationRestoreTabIds(state, session)).toEqual(['local-right'])

  const restored = {
    ...state,
    ...tabActivationPatch(state, localRight, worktreeId, { preservePreview: true }, false)
  }
  expect(isCodeConversationWorkspaceActive(restored, session)).toBe(true)
  expect(codeConversationRestoreTabIds(restored, session)).toEqual([])
  expect(restored.unifiedTabsByWorktree[worktreeId].map((tab) => tab.entityId)).toEqual([
    'local-left-session',
    'remote-right-session',
    'local-right-session'
  ])
  expect(restored.unifiedTabsByWorktree[worktreeId][1]).toBe(remoteRight)

  const withoutReplacement = {
    ...state,
    unifiedTabsByWorktree: { [worktreeId]: [localLeft, remoteRight] }
  }
  expect(isCodeConversationWorkspaceActive(withoutReplacement, session)).toBe(false)
  expect(codeConversationRestoreTabIds(withoutReplacement, session)).toBeNull()

  const beforeGroupsInitialize = { ...state, groupsByWorktree: {}, layoutByWorktree: {} }
  expect(isCodeConversationWorkspaceActive(beforeGroupsInitialize, session)).toBe(false)
  expect(codeConversationRestoreTabIds(beforeGroupsInitialize, session)).toBeNull()
})
