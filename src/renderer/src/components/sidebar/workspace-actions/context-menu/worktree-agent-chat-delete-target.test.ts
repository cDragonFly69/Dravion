// @vitest-environment happy-dom

import { afterEach, expect, it } from 'vitest'
import { useAppStore } from '@/store'
import { TEST_REPO } from '@/store/repos/repo.test-fixture'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import { replaceRuntimeEnvironmentRevisions } from '@/runtime/rpc/environment-revisions/runtime-environment-revision'
import { structuredAgentSessionPaneKey } from '../../../../../../shared/agent-session/view/structured-agent-session-projection'
import type { Tab } from '../../../../../../shared/workspace-layout/tab-groups/tab-types'
import { worktreeAgentChatDeleteTarget } from './worktree-agent-chat-delete-target'

const workspace = makeWorktree({ id: 'repo1::/sample', repoId: TEST_REPO.id })
const chat: Tab = {
  id: 'first-tab',
  entityId: '11111111-1111-4111-8111-111111111111',
  worktreeId: workspace.id,
  groupId: 'group',
  contentType: 'agent-session',
  agentSessionAgent: 'codex',
  label: 'Chat',
  customLabel: null,
  color: null,
  sortOrder: 0,
  createdAt: 1
}
const sibling: Tab = { ...chat, id: 'second-tab', entityId: '22222222-2222-4222-8222-222222222222' }
const pane = (tab: Tab) => structuredAgentSessionPaneKey(tab.id, tab.entityId)
const stateFor = (tabs: Tab[]) => ({
  ...useAppStore.getInitialState(),
  repos: [TEST_REPO],
  worktreesByRepo: { [TEST_REPO.id]: [workspace] },
  unifiedTabsByWorktree: { [workspace.id]: tabs }
})

afterEach(() => replaceRuntimeEnvironmentRevisions([]))

it('pins the clicked chat when legacy unstamped tabs share a workspace', () => {
  const state = stateFor([chat, sibling])
  const target = worktreeAgentChatDeleteTarget(state, workspace, pane(sibling))
  expect(target).toEqual({
    sessionId: sibling.entityId,
    hostId: 'local',
    pairingRevision: undefined
  })
  state.unifiedTabsByWorktree[workspace.id] = [chat]
  expect(target?.sessionId).toBe('22222222-2222-4222-8222-222222222222')
  expect(worktreeAgentChatDeleteTarget(state, workspace, pane(sibling))).toBeNull()
})

it('never turns a child, terminal or foreign-workspace row into deletion of its parent or neighbor', () => {
  const terminal: Tab = { ...sibling, contentType: 'terminal' }
  const foreign: Tab = { ...chat, worktreeId: 'other-workspace' }
  const state = stateFor([chat, terminal])
  expect(
    worktreeAgentChatDeleteTarget(state, workspace, `${pane(chat)}\0subagent:child`)
  ).toBeNull()
  expect(worktreeAgentChatDeleteTarget(state, workspace, pane(terminal))).toBeNull()
  expect(worktreeAgentChatDeleteTarget(stateFor([foreign]), workspace, pane(foreign))).toBeNull()
})

it('captures the remote pairing and rejects host mismatches and unpaired hosts', () => {
  const remote: Tab = { ...chat, executionHostId: 'runtime:peer' }
  const state = stateFor([remote])
  const remoteWorkspace = { ...workspace, hostId: 'runtime:peer' as const }
  expect(worktreeAgentChatDeleteTarget(state, remoteWorkspace, pane(remote))).toBeNull()
  replaceRuntimeEnvironmentRevisions([{ id: 'peer', createdAt: 1, pairingRevision: 11 }])
  const target = worktreeAgentChatDeleteTarget(state, remoteWorkspace, pane(remote))
  expect(target).toEqual({ sessionId: chat.entityId, hostId: 'runtime:peer', pairingRevision: 11 })
  expect(
    worktreeAgentChatDeleteTarget(state, { ...workspace, hostId: 'local' }, pane(remote))
  ).toBeNull()
  replaceRuntimeEnvironmentRevisions([{ id: 'peer', createdAt: 1, pairingRevision: 22 }])
  expect(target?.pairingRevision).toBe(11)
})
