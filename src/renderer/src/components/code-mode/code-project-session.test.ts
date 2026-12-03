import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const fixture = vi.hoisted(() => ({
  appState: {
    activeWorktreeId: 'next',
    setActiveWorktree: () => true,
    setActiveView: () => {}
  },
  close: vi.fn<(sessionId: string) => Promise<void>>(),
  worktrees: [
    { id: 'next', path: '/projects/next', hostId: 'local' },
    { id: 'later', path: '/projects/later', hostId: 'local' }
  ]
}))

vi.mock('sonner', () => ({ toast: { error: () => {} } }))
vi.mock('@/store', () => ({ useAppStore: { getState: () => fixture.appState } }))
vi.mock('@/i18n/i18n', () => ({ translate: (_key: string, fallback: string) => fallback }))
vi.mock('@/store/workspaces/selection/known-worktree-selection', () => ({
  selectKnownWorktreeById: (_state: unknown, id: string) =>
    fixture.worktrees.find((row) => row.id === id)
}))
vi.mock('@/lib/editor/file-operations/editor-file-operation-owner', () => ({
  getEditorFileOperationContext: (
    _state: unknown,
    owner: { worktreeId: string },
    root: string
  ) => ({
    target: { kind: 'local' },
    worktreeId: owner.worktreeId,
    worktreePath: root
  })
}))
vi.mock('@/lib/editor/file-operations/editor-file-operation-provenance', () => ({
  captureEditorFileOperationProvenance: () => ({
    generation: { runtimePairingRevision: 0, route: { executionHostId: 'local' } }
  }),
  assertEditorFileOperationCurrent: () => {}
}))
vi.mock('@/store/workspaces/catalog/workspace-record-fields', () => ({
  selectWorktreesByRepo: () => ({}),
  selectDetectedWorktreesByRepo: () => ({})
}))

import {
  openCurrentCodeProject,
  useCodeMode,
  type CodeProjectSession
} from './code-project-session'

let original: CodeProjectSession
let subscriptions: (() => void)[] = []

function switchFinished(): Promise<void> {
  return new Promise((resolve) => {
    const stop = useCodeMode.subscribe((state, previous) => {
      if (previous.switchingProject && !state.switchingProject) {
        stop()
        resolve()
      }
    })
    subscriptions.push(stop)
  })
}

beforeEach(() => {
  fixture.appState.activeWorktreeId = 'next'
  fixture.worktrees = [
    { id: 'next', path: '/projects/next', hostId: 'local' },
    { id: 'later', path: '/projects/later', hostId: 'local' }
  ]
  fixture.close.mockReset()
  vi.stubGlobal('window', { api: { codeServer: { close: fixture.close } } })
  original = {
    id: 'original-session',
    name: 'original',
    root: '/projects/original',
    worktreeId: 'original',
    executionHostId: 'local',
    source: 'workspace',
    context: {
      target: { kind: 'local' },
      worktreeId: 'original',
      worktreePath: '/projects/original'
    },
    assertCurrent: () => {}
  }
  useCodeMode.setState({
    session: original,
    visible: false,
    dirtyCount: 0,
    ready: true,
    error: null,
    latestPath: 'draft.txt',
    openingFolder: false,
    switchingProject: false,
    phase: 'ready'
  })
})

afterEach(() => {
  for (const stop of subscriptions) {
    stop()
  }
  subscriptions = []
  useCodeMode.setState(useCodeMode.getInitialState(), true)
  vi.unstubAllGlobals()
})

describe('Code workspace replacement ownership', () => {
  it('restores collaboration when the target changes while the previous Code session closes', async () => {
    const closing = Promise.withResolvers<void>()
    fixture.close.mockReturnValue(closing.promise)
    useCodeMode.setState({ visible: true })
    const finished = switchFinished()
    openCurrentCodeProject()

    fixture.worktrees = fixture.worktrees.map((row) =>
      row.id === 'next' ? { ...row, path: '/projects/moved' } : row
    )
    closing.resolve()
    await finished

    expect(useCodeMode.getState()).toMatchObject({
      session: null,
      visible: false,
      switchingProject: false,
      phase: 'stopped',
      error: 'The project path has changed. Open the project again.'
    })
  })

  it('keeps the original session reachable when main rejects a stale clean cache', async () => {
    const closing = Promise.withResolvers<void>()
    fixture.close.mockReturnValue(closing.promise)
    const selectedIds: (string | null)[] = []
    subscriptions.push(
      useCodeMode.subscribe((state) => selectedIds.push(state.session?.id ?? null))
    )
    const finished = switchFinished()

    openCurrentCodeProject()
    expect(useCodeMode.getState().session).toBe(original)
    expect(useCodeMode.getState().switchingProject).toBe(true)

    closing.reject(new Error('The Code workspace still contains an unsaved draft.'))
    await finished

    expect(selectedIds.every((id) => id === 'original-session')).toBe(true)
    expect(useCodeMode.getState()).toMatchObject({
      session: original,
      visible: true,
      error: 'The Code workspace still contains an unsaved draft.',
      switchingProject: false
    })
  })

  it('holds the original session and rejects another switch until close succeeds', async () => {
    const closing = Promise.withResolvers<void>()
    fixture.close.mockReturnValue(closing.promise)
    const finished = switchFinished()
    openCurrentCodeProject()

    fixture.appState.activeWorktreeId = 'later'
    openCurrentCodeProject()
    expect(useCodeMode.getState().session).toBe(original)
    expect(useCodeMode.getState().switchingProject).toBe(true)

    closing.resolve()
    await finished

    expect(useCodeMode.getState().session?.id).not.toBe('original-session')
    expect(useCodeMode.getState()).toMatchObject({
      session: { worktreeId: 'next', root: '/projects/next', executionHostId: 'local' },
      visible: true,
      dirtyCount: null,
      ready: false,
      error: null,
      latestPath: null,
      switchingProject: false,
      phase: 'starting'
    })
  })
})
