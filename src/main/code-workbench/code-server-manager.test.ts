import { describe, expect, it, vi } from 'vitest'
import type {
  CodeServerOpenRequest,
  CodeServerSession
} from '../../shared/code-workbench/code-server-api'
import { CodeServerOwner, type OwnedCodeSession } from './code-server-manager'

function input(sessionId = 'first'): CodeServerOpenRequest {
  return {
    sessionId,
    worktreeId: 'repo::/project',
    root: '/project',
    executionHostId: 'local',
    dark: false
  }
}

function fixture() {
  let current = true
  const sessions: OwnedCodeSession[] = []
  const create = vi.fn((request: CodeServerOpenRequest): OwnedCodeSession => {
    const session: OwnedCodeSession = {
      input: request,
      state: { sessionId: request.sessionId, root: request.root, phase: 'ready', dirtyCount: 0 },
      opened: Promise.resolve({
        sessionId: request.sessionId,
        root: request.root,
        url: 'http://127.0.0.1:32000/',
        runtimeVersion: '4.146.0'
      }),
      origin: 'http://127.0.0.1:32000',
      canReplace: () => session.state.dirtyCount === 0,
      assertClean: vi.fn(async () => {}),
      command: vi.fn(async () => {}),
      close: vi.fn(async () => {}),
      notice: vi.fn()
    }
    sessions.push(session)
    return session
  })
  const authorize = vi.fn(async (request: CodeServerOpenRequest) => request)
  const owner = new CodeServerOwner({ create, authorize, isCurrent: () => current })
  return {
    owner,
    create,
    authorize,
    sessions,
    loseOwner: () => {
      current = false
    }
  }
}

describe('Code server owner lifecycle', () => {
  it('returns post-command save state only while the same owner and session remain current', async () => {
    const { owner, sessions, loseOwner } = fixture()
    await owner.open(input())
    sessions[0].command = async () => {
      sessions[0].state = { ...sessions[0].state, dirtyCount: 1, dirtyFiles: ['draft.txt'] }
    }
    expect(await owner.command('first', { kind: 'settleAutoSave' })).toEqual({
      sessionId: 'first',
      root: '/project',
      phase: 'ready',
      dirtyCount: 1,
      dirtyFiles: ['draft.txt']
    })
    sessions[0].state = { ...sessions[0].state, dirtyCount: 0 }
    sessions[0].command = async () => {
      await owner.open(input('second'))
    }
    await expect(owner.command('first', { kind: 'settleAutoSave' })).rejects.toThrow('replaced')
    sessions[1].command = async () => {
      loseOwner()
    }
    await expect(owner.command('second', { kind: 'settleAutoSave' })).rejects.toThrow('owner')
    await owner.retire()
  })

  it('coalesces duplicate opens and rejects reused identities with different roots', async () => {
    const { owner, create } = fixture()
    await Promise.all([owner.open(input()), owner.open(input())])
    expect(create).toHaveBeenCalledTimes(1)
    await expect(owner.open({ ...input(), root: '/different' })).rejects.toThrow('identity')
    await owner.retire()
  })

  it.each([1, null])('blocks replacement and close while dirty count is %s', async (dirtyCount) => {
    const { owner, sessions, create } = fixture()
    await owner.open(input())
    sessions[0].state.dirtyCount = dirtyCount
    await expect(owner.open(input('second'))).rejects.toThrow('Save')
    await expect(owner.close('first')).rejects.toThrow('Save')
    expect(create).toHaveBeenCalledTimes(1)
    await owner.retire()
    expect(sessions[0].close).toHaveBeenCalledOnce()
  })

  it('late close for a previous session does not terminate its replacement', async () => {
    const { owner, sessions } = fixture()
    await owner.open(input())
    await owner.open(input('second'))
    await owner.close('first')
    expect(sessions[0].close).toHaveBeenCalledOnce()
    expect(sessions[1].close).not.toHaveBeenCalled()
    await owner.command('second', { kind: 'refresh' })
    expect(sessions[1].command).toHaveBeenCalledWith({ kind: 'refresh' })
    await owner.retire()
  })

  it('coalesces duplicate close requests without consulting a retired extension', async () => {
    const { owner, sessions } = fixture()
    await owner.open(input())
    await Promise.all([owner.close('first'), owner.close('first')])
    expect(sessions[0].close).toHaveBeenCalledOnce()
    expect(sessions[0].assertClean).toHaveBeenCalledOnce()
    await owner.retire()
  })

  it('cancels an authorization still in flight before it can create a server', async () => {
    const { owner, authorize, create } = fixture()
    const authorization = Promise.withResolvers<CodeServerOpenRequest>()
    authorize.mockImplementationOnce(() => authorization.promise)
    const opened = owner.open(input())
    const failed = expect(opened).rejects.toThrow('no longer available')
    const closed = owner.close('first')
    authorization.resolve(input())
    await Promise.all([failed, closed])
    expect(create).not.toHaveBeenCalled()
    await owner.retire()
  })

  it('closing startup does not wait behind an unready server', async () => {
    const { owner, create, sessions } = fixture()
    const opening = Promise.withResolvers<CodeServerSession>()
    const created = Promise.withResolvers<void>()
    const factory = create.getMockImplementation()!
    create.mockImplementation((request) => {
      const session = factory(request)
      session.opened = opening.promise
      session.canReplace = () => true
      session.close = vi.fn(async () => {
        opening.reject(new Error('cancelled'))
      })
      created.resolve()
      return session
    })
    const opened = owner.open(input())
    const failed = expect(opened).rejects.toThrow('cancelled')
    await created.promise
    await owner.close('first')
    await failed
    expect(sessions[0].close).toHaveBeenCalledOnce()
    await owner.retire()
  })

  it('revalidates the owner after asynchronous catalog resolution', async () => {
    const { owner, authorize, create, loseOwner } = fixture()
    const authorization = Promise.withResolvers<CodeServerOpenRequest>()
    authorize.mockImplementationOnce(() => authorization.promise)
    const opened = owner.open(input())
    const failed = expect(opened).rejects.toThrow('no longer available')
    loseOwner()
    authorization.resolve(input())
    await failed
    expect(create).not.toHaveBeenCalled()
    await owner.retire()
  })

  it('a fresh draft rejection preserves the old session and its ability to save', async () => {
    const { owner, sessions } = fixture()
    await owner.open(input())
    sessions[0].assertClean = vi.fn(async () => {
      throw new Error('Unsaved files')
    })
    await expect(owner.close('first')).rejects.toThrow('Unsaved files')
    expect(sessions[0].close).not.toHaveBeenCalled()
    await owner.command('first', { kind: 'saveAll' })
    expect(sessions[0].command).toHaveBeenCalledWith({ kind: 'saveAll' })
    await owner.retire()
  })

  it.each(['failed', 'unresponsive'] as const)(
    'recovers a %s session at the same authorized root without treating unknown drafts as clean',
    async (phase) => {
      const { owner, sessions, create } = fixture()
      await owner.open(input())
      await expect(owner.recover('first')).rejects.toThrow('failed')
      sessions[0].state = { ...sessions[0].state, phase, dirtyCount: null }
      await expect(owner.close('first')).rejects.toThrow('Unsaved state must be known')
      const recovered = await Promise.all([owner.recover('first'), owner.recover('first')])
      expect(recovered[0]).toEqual(recovered[1])
      expect(create).toHaveBeenCalledTimes(2)
      expect(sessions[0].close).toHaveBeenCalledOnce()
      expect(sessions[0].assertClean).not.toHaveBeenCalled()
      expect(sessions[1].input).toEqual(sessions[0].input)
      await owner.retire()
    }
  )

  it('refuses recovery when the catalog now resolves a different root', async () => {
    const { owner, sessions, authorize } = fixture()
    await owner.open(input())
    sessions[0].state.phase = 'failed'
    authorize.mockResolvedValueOnce({ ...input(), root: '/replaced-root' })
    await expect(owner.recover('first')).rejects.toThrow('root changed')
    expect(sessions[0].close).not.toHaveBeenCalled()
    await owner.retire()
  })
})
