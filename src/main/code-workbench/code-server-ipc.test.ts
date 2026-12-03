import { EventEmitter } from 'node:events'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  CodeServerOpenRequest,
  CodeServerState
} from '../../shared/code-workbench/code-server-api'
import type { TavroRuntimeService } from '../runtime/tavro-runtime'
import type { CodeRuntimePaths } from './code-server-runtime'
import type * as CodeServerValidation from './code-server-validation'

type TestCodeSession = {
  input: CodeServerOpenRequest
  paths: CodeRuntimePaths
  state: CodeServerState
  close: ReturnType<typeof vi.fn>
  notice: ReturnType<typeof vi.fn>
  requestOpenFolder: (path: string) => void
}

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(async (input: CodeServerOpenRequest) => input),
  resolveSupervisor: vi.fn(async () => '/test-app/out/main/code-server-supervisor-entry.js'),
  handlers: new Map<string, (...args: unknown[]) => unknown>(),
  sessions: new Array<TestCodeSession>()
}))
vi.mock('electron', () => ({
  app: { isPackaged: false, getAppPath: () => '/test-app' },
  BrowserWindow: { fromWebContents: (sender: { window: unknown }) => sender.window },
  ipcMain: {
    handle: (name: string, handler: (...args: unknown[]) => unknown) =>
      mocks.handlers.set(name, handler)
  }
}))
vi.mock('../ipc/ui', () => ({
  isTrustedUIRenderer: (sender: { trusted: boolean }) => sender.trusted
}))
vi.mock('../workspaces/execution-host/local-project-runtime-resolution', () => ({
  resolveLocalProjectRuntimeForWorktreeId: () => undefined
}))
vi.mock('../worker-threads/forked-child-entry-path', () => ({
  resolveForkedChildEntryPathAsync: mocks.resolveSupervisor
}))
vi.mock('./code-server-validation', async (original) => ({
  ...(await original<typeof CodeServerValidation>()),
  authorizeCodeServerWorkspace: mocks.authorize
}))
vi.mock('./code-server-session', () => ({
  ManagedCodeSession: class {
    state: CodeServerState
    origin = 'http://127.0.0.1:32000'
    opened: Promise<unknown>
    close = vi.fn(async () => {})
    command = vi.fn(async () => {})
    assertClean = vi.fn(async () => {})
    notice = vi.fn()
    canReplace = () => this.state.dirtyCount === 0
    constructor(
      readonly input: CodeServerOpenRequest,
      readonly paths: CodeRuntimePaths,
      _cookies: unknown,
      _publish: unknown,
      readonly requestOpenFolder: (path: string) => void
    ) {
      this.state = { sessionId: input.sessionId, root: input.root, phase: 'ready', dirtyCount: 0 }
      this.opened = Promise.resolve({
        sessionId: input.sessionId,
        root: input.root,
        url: `${this.origin}/?folder=${input.root}`,
        runtimeVersion: '4.146.0'
      })
      mocks.sessions.push(this)
    }
  }
}))

beforeEach(() => {
  vi.resetModules()
  mocks.handlers.clear()
  mocks.sessions.splice(0)
  mocks.authorize.mockReset().mockImplementation(async (input) => input)
  mocks.resolveSupervisor
    .mockReset()
    .mockResolvedValue('/test-app/out/main/code-server-supervisor-entry.js')
})

async function fixture() {
  const mainFrame = { url: 'file:///test/index.html' }
  const window = Object.assign(new EventEmitter(), { isDestroyed: () => false })
  const sender = Object.assign(new EventEmitter(), {
    id: 1,
    trusted: true,
    mainFrame,
    window,
    isDestroyed: () => false,
    session: { cookies: {} },
    send: vi.fn()
  })
  const event = { sender, senderFrame: mainFrame }
  const input: CodeServerOpenRequest = {
    sessionId: 'test',
    root: '/project',
    worktreeId: 'repo::/project',
    executionHostId: 'local',
    dark: true
  }
  const { registerCodeServerHandlers, shutdownCodeServers } = await import('./code-server-ipc')
  await registerCodeServerHandlers(
    { getProfileStorageDirectory: () => '/test-profile' },
    { resolveRuntimeFileTarget: vi.fn<TavroRuntimeService['resolveRuntimeFileTarget']>() }
  )
  const call = (channel: string, ...args: unknown[]) => mocks.handlers.get(channel)!(event, ...args)
  return { mainFrame, window, sender, event, input, call, shutdownCodeServers }
}

describe('Code server IPC ownership', () => {
  it('resolves the supervisor once before registering and reuses it across workspace sessions', async () => {
    const f = await fixture()
    expect(mocks.resolveSupervisor).toHaveBeenCalledExactlyOnceWith(
      'code-server-supervisor-entry.js',
      '/test-app',
      false
    )
    await f.call('codeServer:open', f.input)
    await f.call('codeServer:open', { ...f.input, sessionId: 'second' })
    expect(mocks.sessions).toHaveLength(2)
    expect(mocks.sessions.map((session) => session.paths.supervisorEntry)).toEqual([
      '/test-app/out/main/code-server-supervisor-entry.js',
      '/test-app/out/main/code-server-supervisor-entry.js'
    ])
    expect(mocks.resolveSupervisor).toHaveBeenCalledOnce()
    await f.shutdownCodeServers()
  })

  it('does not register handlers when supervisor path resolution fails', async () => {
    const error = new Error('entry access denied')
    mocks.resolveSupervisor.mockRejectedValueOnce(error)
    await expect(fixture()).rejects.toBe(error)
    expect(mocks.handlers.size).toBe(0)
    expect(mocks.sessions).toHaveLength(0)
  })

  it('denies untrusted windows and subframes even when they know the session ID', async () => {
    const f = await fixture()
    const open = mocks.handlers.get('codeServer:open')!
    await expect(
      open({ ...f.event, senderFrame: { parent: f.mainFrame } }, f.input)
    ).rejects.toThrow('trusted')
    f.sender.trusted = false
    await expect(open(f.event, f.input)).rejects.toThrow('trusted')
    expect(mocks.sessions).toHaveLength(0)
    await f.shutdownCodeServers()
  })

  it('publishes known-empty startup failures only when this owner has no existing session', async () => {
    const f = await fixture()
    mocks.authorize.mockRejectedValueOnce(new Error('catalog refused'))
    await expect(f.call('codeServer:open', f.input)).rejects.toThrow('catalog refused')
    expect(f.sender.send).toHaveBeenCalledWith(
      'codeServer:stateChanged',
      expect.objectContaining({ sessionId: 'test', phase: 'failed', dirtyCount: 0 })
    )
    f.sender.send.mockClear()
    await f.call('codeServer:open', f.input)
    mocks.authorize.mockRejectedValueOnce(new Error('another refusal'))
    await expect(f.call('codeServer:open', { ...f.input, sessionId: 'other' })).rejects.toThrow(
      'another refusal'
    )
    expect(f.sender.send).not.toHaveBeenCalled()
    await f.shutdownCodeServers()
  })

  it('keeps drafts during a blocked top-level navigation and retires after a committed document change', async () => {
    const f = await fixture()
    await f.call('codeServer:open', f.input)
    mocks.sessions[0].state.dirtyCount = 2
    f.sender.emit('did-start-navigation', {
      isMainFrame: true,
      isSameDocument: false,
      url: 'https://example.com'
    })
    expect(mocks.sessions[0].close).not.toHaveBeenCalled()
    f.sender.emit('did-frame-navigate', {}, 'file:///new-document', 200, 'OK', true)
    await f.shutdownCodeServers()
    expect(mocks.sessions[0].close).toHaveBeenCalledOnce()
  })

  it('retires a failed or dirty session when its actual window closes', async () => {
    const f = await fixture()
    await f.call('codeServer:open', f.input)
    mocks.sessions[0].state.dirtyCount = null
    f.window.emit('closed')
    await f.shutdownCodeServers()
    expect(mocks.sessions[0].close).toHaveBeenCalledOnce()
  })

  it.each(['', 'about:blank'])(
    'allows the owned workspace to load from an uncommitted iframe URL %j',
    async (url) => {
      const f = await fixture()
      await f.call('codeServer:open', f.input)
      const navigation = {
        frame: { parent: f.mainFrame, name: 'dravion-code-test', url },
        url: 'http://127.0.0.1:32000/?folder=/project',
        isMainFrame: false,
        preventDefault: vi.fn()
      }
      f.sender.emit('will-frame-navigate', navigation)
      expect(navigation.preventDefault).not.toHaveBeenCalled()
      expect(f.sender.send).not.toHaveBeenCalled()
      expect(mocks.sessions[0].close).not.toHaveBeenCalled()
      await f.shutdownCodeServers()
    }
  )

  it('keeps an uncommitted iframe within its authorized origin and workspace route', async () => {
    const f = await fixture()
    await f.call('codeServer:open', f.input)
    for (const url of [
      'https://example.com/?folder=/project',
      'http://127.0.0.1:32001/?folder=/project',
      'http://127.0.0.1:32000/login?folder=/project',
      'http://127.0.0.1:32000/?workspace=/other.code-workspace',
      'http://127.0.0.1:32000/?folder=/project&folder=/other'
    ]) {
      const navigation = {
        frame: { parent: f.mainFrame, name: 'dravion-code-test', url: '' },
        url,
        isMainFrame: false,
        preventDefault: vi.fn()
      }
      f.sender.emit('will-frame-navigate', navigation)
      expect(navigation.preventDefault, url).toHaveBeenCalledOnce()
    }
    expect(f.sender.send).not.toHaveBeenCalled()
    expect(mocks.sessions[0].close).not.toHaveBeenCalled()
    await f.shutdownCodeServers()
  })

  it.each(['', 'about:blank'])(
    'leaves another iframe initial external navigation alone when its current URL is %j',
    async (url) => {
      const f = await fixture()
      await f.call('codeServer:open', f.input)
      const navigation = {
        frame: { parent: f.mainFrame, name: 'project-preview', url },
        url: 'https://example.com/preview',
        isMainFrame: false,
        preventDefault: vi.fn()
      }
      f.sender.emit('will-frame-navigate', navigation)
      expect(navigation.preventDefault).not.toHaveBeenCalled()
      expect(f.sender.send).not.toHaveBeenCalled()
      expect(mocks.sessions[0].close).not.toHaveBeenCalled()
      await f.shutdownCodeServers()
    }
  )

  it('validates navigation into the Code origin even from an iframe with another name', async () => {
    const f = await fixture()
    await f.call('codeServer:open', f.input)
    const navigation = {
      frame: { parent: f.mainFrame, name: 'project-preview', url: '' },
      url: 'http://127.0.0.1:32000/?workspace=/other.code-workspace',
      isMainFrame: false,
      preventDefault: vi.fn()
    }
    f.sender.emit('will-frame-navigate', navigation)
    expect(navigation.preventDefault).toHaveBeenCalledOnce()
    expect(f.sender.send).not.toHaveBeenCalled()
    await f.shutdownCodeServers()
  })

  it('forwards folder requests only from the current clean session and live trusted window', async () => {
    const f = await fixture()
    await f.call('codeServer:open', f.input)
    const first = mocks.sessions[0]
    first.requestOpenFolder('/new')
    expect(f.sender.send).toHaveBeenCalledExactlyOnceWith('codeServer:open-folder-requested', {
      sessionId: 'test',
      path: '/new'
    })
    f.sender.send.mockClear()
    first.state.dirtyCount = null
    first.requestOpenFolder('/unknown')
    first.state.dirtyCount = 1
    first.requestOpenFolder('/dirty')
    first.state.dirtyCount = 0
    first.state.phase = 'failed'
    first.requestOpenFolder('/failed')
    first.state.phase = 'ready'
    f.sender.trusted = false
    first.requestOpenFolder('/untrusted')
    f.sender.trusted = true
    first.state.phase = 'failed'
    await f.call('codeServer:recover', f.input.sessionId)
    expect(mocks.sessions[1].input.sessionId).toBe(first.input.sessionId)
    first.state.phase = 'ready'
    first.requestOpenFolder('/stale')
    f.window.emit('closed')
    mocks.sessions[1].requestOpenFolder('/closed-window')
    expect(f.sender.send).not.toHaveBeenCalled()
    await f.shutdownCodeServers()
  })

  it('blocks root-changing navigation without treating it as an Open Folder request', async () => {
    const f = await fixture()
    await f.call('codeServer:open', f.input)
    const frame = { parent: f.mainFrame, url: 'http://127.0.0.1:32000/?folder=/project' }
    const navigate = (url: string) => {
      const navigation = { frame, url, isMainFrame: false, preventDefault: vi.fn() }
      f.sender.emit('will-frame-navigate', navigation)
      return navigation
    }
    expect(navigate('http://127.0.0.1:32000/?folder=/new').preventDefault).toHaveBeenCalledOnce()
    expect(f.sender.send).not.toHaveBeenCalled()
    expect(mocks.sessions[0].notice).toHaveBeenCalledOnce()
    mocks.sessions[0].state.dirtyCount = null
    expect(
      navigate('http://127.0.0.1:32000/?folder=/another').preventDefault
    ).toHaveBeenCalledOnce()
    expect(f.sender.send).not.toHaveBeenCalled()
    expect(navigate('https://example.com').preventDefault).toHaveBeenCalledOnce()
    await f.shutdownCodeServers()
  })
})
