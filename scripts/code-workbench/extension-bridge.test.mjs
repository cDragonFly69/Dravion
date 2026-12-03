import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import vm from 'node:vm'

const extensionFile = new URL(
  '../../resources/code-workbench-extension/extension.cjs',
  import.meta.url
)
const extensionSource = await readFile(extensionFile, 'utf8')
const TEST_TIMEOUT_MS = 5_000

async function activateExtension(t, options = {}) {
  const root = options.root ?? '/project'
  const events = new EventEmitter()
  const messages = []
  const openedFiles = []
  const connections = []
  const commands = new Map()
  const context = { subscriptions: [] }
  const subscribe = (event) => (listener) => {
    events.on(event, listener)
    return { dispose: () => events.off(event, listener) }
  }
  const vscode = {
    ConfigurationTarget: { Global: 1 },
    TabInputText: class {},
    TabInputTextDiff: class {},
    TabInputNotebook: class {},
    TabInputNotebookDiff: class {},
    Uri: { file: (fsPath) => ({ fsPath }) },
    commands: {
      executeCommand: async () => undefined,
      registerCommand: (name, handler) => {
        commands.set(name, handler)
        return { dispose: () => commands.delete(name) }
      }
    },
    window: {
      registerWebviewViewProvider: () => ({ dispose() {} }),
      createOutputChannel: () => ({ appendLine() {}, dispose() {} }),
      showTextDocument: async (uri) => openedFiles.push(uri.fsPath),
      showOpenDialog: options.showOpenDialog ?? (async () => undefined),
      tabGroups: { all: [], onDidChangeTabs: subscribe('tabs') }
    },
    workspace: {
      saveAll: options.saveAll ?? (async () => true),
      getConfiguration: () => ({
        inspect: () => ({ globalValue: true }),
        get: () => options.autoSave ?? 'off'
      }),
      workspaceFolders: [{ uri: { fsPath: options.workspaceRoot ?? root } }],
      textDocuments: [],
      notebookDocuments: [],
      ...Object.fromEntries(
        [
          'OpenTextDocument',
          'ChangeTextDocument',
          'SaveTextDocument',
          'CloseTextDocument',
          'OpenNotebookDocument',
          'ChangeNotebookDocument',
          'SaveNotebookDocument',
          'CloseNotebookDocument',
          'ChangeWorkspaceFolders'
        ].map((name) => [`onDid${name}`, subscribe(name)])
      )
    }
  }
  class BridgeSocket {
    static OPEN = 1
    readyState = 0
    listeners = new Map()

    constructor() {
      connections.push(this)
    }

    addEventListener(event, listener) {
      const listeners = this.listeners.get(event) ?? []
      listeners.push(listener)
      this.listeners.set(event, listeners)
    }

    send(message) {
      messages.push(JSON.parse(message))
    }

    async dispatch(event, payload = {}) {
      await Promise.all((this.listeners.get(event) ?? []).map((listener) => listener(payload)))
    }

    close() {
      this.readyState = 3
      for (const listener of this.listeners.get('close') ?? []) {
        listener()
      }
    }
  }
  const module = { exports: {} }
  vm.runInNewContext(
    extensionSource,
    {
      module,
      require(id) {
        if (id === 'vscode') {
          return vscode
        }
        if (id === 'node:path') {
          return options.paths ?? path.posix
        }
        if (id === 'node:fs/promises') {
          return { realpath: options.realpath ?? realpath }
        }
        throw new Error(`Unexpected extension dependency: ${id}`)
      },
      process: {
        env: {
          DRAVION_CODE_BRIDGE_URL: 'ws://127.0.0.1:32123/test-bridge',
          DRAVION_CODE_ROOT: root
        }
      },
      URL,
      WebSocket: BridgeSocket,
      setTimeout,
      clearTimeout
    },
    { filename: extensionFile.pathname, timeout: 1_000 }
  )
  t.after(() => {
    for (const disposable of context.subscriptions) {
      disposable.dispose()
    }
  })
  await module.exports.activate(context)
  assert.equal(connections.length, 1)
  const connection = connections[0]
  connection.readyState = BridgeSocket.OPEN
  await connection.dispatch('open')
  let nextId = 0
  return {
    vscode,
    messages,
    openedFiles,
    openFolder: () => commands.get('workbench.action.files.openFolder')(),
    emit: (event) => events.emit(event),
    async command(command) {
      const id = `request-${++nextId}`
      await connection.dispatch('message', {
        data: JSON.stringify({ type: 'command', id, command })
      })
      const reply = messages.find((message) => message.type === 'reply' && message.id === id)
      assert.ok(reply, `Missing reply for ${command.kind}`)
      return reply
    }
  }
}

test(
  'native Open Folder delegates without unloading and rejects drafts before and after selection',
  { timeout: TEST_TIMEOUT_MS },
  async (t) => {
    let select
    let dialogCount = 0
    const bridge = await activateExtension(t, {
      realpath: async () => '/project',
      showOpenDialog: async (options) => {
        dialogCount++
        assert.equal(options.canSelectFiles, false)
        assert.equal(options.canSelectMany, false)
        return new Promise((resolve) => {
          select = resolve
        })
      }
    })
    const draft = { isDirty: true, uri: { scheme: 'file' } }
    bridge.vscode.workspace.textDocuments.push(draft)
    await assert.rejects(bridge.openFolder(), /Save or revert/)
    assert.equal(dialogCount, 0)
    draft.isDirty = false
    const changing = bridge.openFolder()
    draft.isDirty = true
    select([{ fsPath: '/next-project' }])
    await assert.rejects(changing, /Save or revert/)
    assert.equal(
      bridge.messages.some((message) => message.type === 'openFolder'),
      false
    )
    draft.isDirty = false
    const cancelled = bridge.openFolder()
    select(undefined)
    await cancelled
    assert.equal(
      bridge.messages.some((message) => message.type === 'openFolder'),
      false
    )
    const accepted = bridge.openFolder()
    select([{ fsPath: '/next-project' }])
    await accepted
    assert.deepEqual(bridge.messages.at(-1), {
      type: 'openFolder',
      root: '/project',
      path: '/next-project'
    })
    assert.equal((await bridge.command({ kind: 'assertClean' })).ok, true)
  }
)

test(
  'Windows drive casing preserves the authenticated workspace identity',
  { timeout: TEST_TIMEOUT_MS },
  async (t) => {
    const bridge = await activateExtension(t, {
      root: 'C:\\work\\project',
      workspaceRoot: 'c:\\work\\project',
      paths: path.win32,
      realpath: async () => 'C:\\work\\project'
    })
    assert.deepEqual(bridge.messages, [
      { type: 'state', root: 'C:\\work\\project', dirtyCount: 0, dirtyFiles: [] }
    ])
    assert.equal((await bridge.command({ kind: 'assertClean' })).ok, true)
  }
)

test(
  'dirty state includes custom editors without double-counting text or notebook tabs',
  { timeout: TEST_TIMEOUT_MS },
  async (t) => {
    const bridge = await activateExtension(t, { realpath: async () => '/project' })
    const { vscode } = bridge
    const text = { isDirty: true, uri: { scheme: 'file', fsPath: '/project/src/index.ts' } }
    const notebook = { isDirty: true, uri: { scheme: 'file', fsPath: '/project/notebook.ipynb' } }
    const custom = { isDirty: true, input: {}, label: 'diagram.drawio' }
    vscode.workspace.textDocuments = [
      text,
      { isDirty: false, uri: { scheme: 'file' } },
      { isDirty: true, uri: { scheme: 'vscode-notebook-cell' } }
    ]
    vscode.workspace.notebookDocuments = [notebook, { isDirty: false }]
    vscode.window.tabGroups.all = [
      {
        tabs: [
          custom,
          { isDirty: true, input: new vscode.TabInputText() },
          { isDirty: true, input: new vscode.TabInputTextDiff() },
          { isDirty: true, input: new vscode.TabInputNotebook() },
          { isDirty: true, input: new vscode.TabInputNotebookDiff() },
          { isDirty: false, input: {} }
        ]
      }
    ]
    bridge.emit('ChangeTextDocument')
    assert.deepEqual(bridge.messages.at(-1), {
      type: 'state',
      root: '/project',
      dirtyCount: 3,
      dirtyFiles: ['src/index.ts', 'notebook.ipynb', 'diagram.drawio']
    })

    text.isDirty = false
    notebook.isDirty = false
    bridge.emit('SaveNotebookDocument')
    assert.equal(bridge.messages.at(-1).dirtyCount, 1)
    custom.isDirty = false
    bridge.emit('tabs')
    assert.deepEqual(bridge.messages.at(-1), {
      type: 'state',
      root: '/project',
      dirtyCount: 0,
      dirtyFiles: []
    })
  }
)

test(
  'assertClean rechecks current drafts before acknowledging a close',
  { timeout: TEST_TIMEOUT_MS },
  async (t) => {
    const bridge = await activateExtension(t, { realpath: async () => '/project' })
    bridge.vscode.workspace.textDocuments.push({ isDirty: true, uri: { scheme: 'untitled' } })
    const reply = await bridge.command({ kind: 'assertClean' })
    assert.equal(reply.ok, false)
    assert.match(reply.error, /Save or revert/)
    assert.deepEqual(bridge.messages.at(-2), {
      type: 'state',
      root: '/project',
      dirtyCount: 1,
      dirtyFiles: ['Untitled']
    })

    bridge.vscode.workspace.textDocuments[0].isDirty = false
    assert.equal((await bridge.command({ kind: 'assertClean' })).ok, true)
    assert.deepEqual(bridge.messages.at(-2), {
      type: 'state',
      root: '/project',
      dirtyCount: 0,
      dirtyFiles: []
    })
  }
)

test(
  'assertClean refuses a changed workspace even when every document is clean',
  { timeout: TEST_TIMEOUT_MS },
  async (t) => {
    const bridge = await activateExtension(t, { realpath: async () => '/project' })
    bridge.vscode.workspace.workspaceFolders = [{ uri: { fsPath: '/different-project' } }]
    const reply = await bridge.command({ kind: 'assertClean' })
    assert.equal(reply.ok, false)
    assert.match(reply.error, /Workspace changed/)
    bridge.emit('ChangeWorkspaceFolders')
    assert.equal(bridge.messages.at(-1).type, 'error')
    assert.match(bridge.messages.at(-1).error, /Workspace changed/)
  }
)

test(
  'dirty labels are bounded without truncating the dirty count',
  { timeout: TEST_TIMEOUT_MS },
  async (t) => {
    const bridge = await activateExtension(t, { realpath: async () => '/project' })
    bridge.vscode.workspace.textDocuments = Array.from({ length: 12 }, (_, index) => ({
      isDirty: true,
      uri: { scheme: 'file', fsPath: `/project/${index}\n${'x'.repeat(200)}` }
    }))
    bridge.emit('ChangeTextDocument')
    const state = bridge.messages.at(-1)
    assert.equal(state.dirtyCount, 12)
    assert.equal(state.dirtyFiles.length, 10)
    assert.ok(state.dirtyFiles.every((label) => label.length === 160 && !label.includes('\n')))
  }
)

test(
  'saveAll preserves cancelled or remaining drafts and publishes clean state before success',
  { timeout: TEST_TIMEOUT_MS },
  async (t) => {
    const draft = { isDirty: true, uri: { scheme: 'untitled', path: 'Untitled-1' } }
    let outcome = 'cancel'
    const bridge = await activateExtension(t, {
      realpath: async () => '/project',
      saveAll: async (includeUntitled) => {
        assert.equal(includeUntitled, true)
        if (outcome === 'saved') {
          draft.isDirty = false
        }
        return outcome !== 'cancel'
      }
    })
    bridge.vscode.workspace.textDocuments = [draft]
    assert.equal((await bridge.command({ kind: 'saveAll' })).ok, false)
    assert.equal(draft.isDirty, true)
    outcome = 'still-dirty'
    assert.equal((await bridge.command({ kind: 'saveAll' })).ok, false)
    outcome = 'saved'
    assert.equal((await bridge.command({ kind: 'saveAll' })).ok, true)
    assert.deepEqual(bridge.messages.at(-2), {
      type: 'state',
      root: '/project',
      dirtyCount: 0,
      dirtyFiles: []
    })
  }
)

test(
  'closing waits for native auto-save and never grants permission to discard remaining drafts',
  { timeout: TEST_TIMEOUT_MS },
  async (t) => {
    const draft = {
      isDirty: true,
      isUntitled: false,
      languageId: 'plaintext',
      uri: { scheme: 'file', fsPath: '/project/example.txt' }
    }
    const bridge = await activateExtension(t, {
      realpath: async () => '/project',
      autoSave: 'afterDelay'
    })
    bridge.vscode.workspace.textDocuments = [draft]
    const waiting = bridge.command({ kind: 'settleAutoSave' })
    assert.equal(
      bridge.messages.some((message) => message.type === 'reply'),
      false
    )
    assert.equal((await bridge.command({ kind: 'assertClean' })).ok, false)
    draft.isDirty = false
    bridge.emit('SaveTextDocument')
    assert.equal((await waiting).ok, true)
    assert.equal(bridge.messages.at(-2).dirtyCount, 0)
    draft.isDirty = true
    draft.isUntitled = true
    assert.equal((await bridge.command({ kind: 'settleAutoSave' })).ok, true)
    assert.equal((await bridge.command({ kind: 'assertClean' })).ok, false)
    assert.equal(draft.isDirty, true)
    const manual = await activateExtension(t, { realpath: async () => '/project' })
    manual.vscode.workspace.textDocuments = [{ ...draft, isUntitled: false }]
    assert.equal((await manual.command({ kind: 'settleAutoSave' })).ok, true)
    assert.equal((await manual.command({ kind: 'assertClean' })).ok, false)
  }
)

test(
  'openFile confines real files to the workspace, including symlink targets',
  { timeout: TEST_TIMEOUT_MS },
  async (t) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'dravion-code-extension-test-'))
    t.after(() => rm(directory, { recursive: true, force: true }))
    const root = path.join(directory, 'project')
    const sibling = path.join(directory, 'project-other')
    await Promise.all([mkdir(root), mkdir(sibling)])
    const insideFile = path.join(root, 'inside.txt')
    const outsideFile = path.join(sibling, 'outside.txt')
    await Promise.all([writeFile(insideFile, 'inside\n'), writeFile(outsideFile, 'outside\n')])
    await symlink(
      sibling,
      path.join(root, 'escape'),
      process.platform === 'win32' ? 'junction' : 'dir'
    )
    const canonicalRoot = await realpath(root)
    const bridge = await activateExtension(t, { root: canonicalRoot, paths: path })
    assert.equal((await bridge.command({ kind: 'openFile', path: 'inside.txt' })).ok, true)
    assert.deepEqual(bridge.openedFiles, [await realpath(insideFile)])

    for (const requestedPath of [
      '../project-other/outside.txt',
      outsideFile,
      'escape/outside.txt'
    ]) {
      const reply = await bridge.command({ kind: 'openFile', path: requestedPath })
      assert.equal(reply.ok, false, requestedPath)
      assert.match(reply.error, /outside the current workspace/, requestedPath)
    }
    assert.deepEqual(bridge.openedFiles, [await realpath(insideFile)])
  }
)
