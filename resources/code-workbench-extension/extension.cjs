'use strict'

const vscode = require('vscode')
const path = require('node:path')
const { realpath } = require('node:fs/promises')

const MAX_MESSAGE_BYTES = 64 * 1024
const RECONNECT_DELAY_MS = 1_000
const MAX_DIRTY_FILES = 10
const MAX_DIRTY_LABEL_LENGTH = 160
const AUTO_SAVE_CLOSE_GRACE_MS = 5_000

function insideRoot(root, candidate) {
  const relative = path.relative(root, candidate)
  return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative)
}

async function activate(context) {
  const address = new URL(process.env.DRAVION_CODE_BRIDGE_URL)
  const root = await realpath(process.env.DRAVION_CODE_ROOT)
  if (address.protocol !== 'ws:' || address.hostname !== '127.0.0.1' || !address.port) {
    throw new Error('Tavro requires an authenticated local workbench bridge.')
  }
  const output = vscode.window.createOutputChannel('Tavro Workbench')
  let socket
  let disposed = false
  let reconnect
  const autoSaveWaiters = new Set()
  const conversations = vscode.window.registerWebviewViewProvider('dravion.conversations', {
    resolveWebviewView(view) {
      view.webview.options = { enableScripts: false, localResourceRoots: [] }
      // The owning renderer composites its existing live conversation into this native view.
      view.webview.html =
        '<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><style>body{background:var(--vscode-sideBar-background);color:var(--vscode-descriptionForeground);font:var(--vscode-font-size) var(--vscode-font-family);padding:12px}</style></head><body>Tavro</body></html>'
    }
  })
  const showConversations = async () => {
    const configuration = vscode.workspace.getConfiguration('chat')
    const builtIn = configuration.inspect('disableAIFeatures')
    if (builtIn?.globalValue === undefined && builtIn?.workspaceValue === undefined) {
      await configuration.update('disableAIFeatures', true, vscode.ConfigurationTarget.Global)
    }
    await vscode.commands.executeCommand('dravion.conversations.focus', { preserveFocus: true })
  }
  const dirtyLabel = (uri, fallback = 'Untitled') => {
    const file = uri?.fsPath || uri?.path
    const label = file
      ? uri.scheme === 'file' && insideRoot(root, file)
        ? path.relative(root, file)
        : file
      : fallback
    return label.replace(/[\p{Cc}\p{Cf}]/gu, ' ').slice(0, MAX_DIRTY_LABEL_LENGTH) || 'Untitled'
  }
  const readDirtyState = () => {
    const folders = vscode.workspace.workspaceFolders ?? []
    const workspaceRoot = folders.length === 1 ? folders[0].uri.fsPath : ''
    if (!workspaceRoot || path.relative(root, workspaceRoot) !== '') {
      throw new Error('Workspace changed. Open folders through the Tavro title bar.')
    }
    const dirtyFiles = [
      ...vscode.workspace.textDocuments
        .filter((document) => document.isDirty && document.uri.scheme !== 'vscode-notebook-cell')
        .map((document) => dirtyLabel(document.uri, document.fileName)),
      ...vscode.workspace.notebookDocuments
        .filter((document) => document.isDirty)
        .map((document) => dirtyLabel(document.uri)),
      ...vscode.window.tabGroups.all.flatMap((group) =>
        group.tabs
          .filter(
            (tab) =>
              tab.isDirty &&
              !(tab.input instanceof vscode.TabInputText) &&
              !(tab.input instanceof vscode.TabInputTextDiff) &&
              !(tab.input instanceof vscode.TabInputNotebook) &&
              !(tab.input instanceof vscode.TabInputNotebookDiff)
          )
          .map((tab) => dirtyLabel(tab.input?.uri, tab.label))
      )
    ]
    return { dirtyCount: dirtyFiles.length, dirtyFiles: dirtyFiles.slice(0, MAX_DIRTY_FILES) }
  }
  const reportState = () => {
    for (const notify of autoSaveWaiters) {
      notify()
    }
    if (socket?.readyState !== WebSocket.OPEN) {
      return
    }
    try {
      socket.send(JSON.stringify({ type: 'state', root, ...readDirtyState() }))
    } catch (error) {
      socket.send(JSON.stringify({ type: 'error', error: error.message }))
    }
  }
  const assertClean = () => {
    if (readDirtyState().dirtyCount !== 0) {
      reportState()
      throw new Error('Save or revert your Code edits before closing this workspace.')
    }
  }
  const hasPendingAutoSave = () =>
    [...vscode.workspace.textDocuments, ...vscode.workspace.notebookDocuments].some(
      (document) =>
        document.isDirty &&
        !document.isUntitled &&
        document.uri.scheme !== 'vscode-notebook-cell' &&
        vscode.workspace
          .getConfiguration('files', document.languageId ? document : document.uri)
          .get('autoSave') === 'afterDelay'
    )
  const settleAutoSave = async () => {
    readDirtyState()
    if (!hasPendingAutoSave()) {
      return
    }
    // Let native auto-save finish; never force-save conflicts, untitled files or manual mode.
    await new Promise((resolve) => {
      const notify = (finished = false) => {
        if (finished || !hasPendingAutoSave()) {
          clearTimeout(deadline)
          autoSaveWaiters.delete(notify)
          resolve()
        }
      }
      const deadline = setTimeout(() => notify(true), AUTO_SAVE_CLOSE_GRACE_MS)
      autoSaveWaiters.add(notify)
      notify()
    })
  }
  const openFolder = async () => {
    assertClean()
    if (socket?.readyState !== WebSocket.OPEN) {
      throw new Error('The owning Tavro window is unavailable.')
    }
    const selected = await vscode.window.showOpenDialog({
      defaultUri: vscode.Uri.file(root),
      canSelectFiles: false,
      canSelectFolders: true,
      canSelectMany: false,
      openLabel: 'Open Folder'
    })
    if (!selected?.length) {
      return
    }
    assertClean()
    if (socket?.readyState !== WebSocket.OPEN) {
      throw new Error('The owning Tavro window is unavailable.')
    }
    // Let Dravion authorize and close the old root before Code begins unloading it.
    reportState()
    socket.send(JSON.stringify({ type: 'openFolder', root, path: selected[0].fsPath }))
  }
  const execute = async (command) => {
    switch (command?.kind) {
      case 'toggleSidebar':
        return vscode.commands.executeCommand('workbench.action.toggleSidebarVisibility')
      case 'showConversations':
        return showConversations()
      case 'refresh':
        // Refresh the explorer; the file service owns disk reloads and dirty conflicts.
        return vscode.commands.executeCommand('workbench.files.action.refreshFilesExplorer')
      case 'openFile': {
        if (typeof command.path !== 'string' || command.path.length > 4096) {
          throw new Error('Invalid file path.')
        }
        const filePath = await realpath(path.resolve(root, command.path))
        if (!insideRoot(root, filePath)) {
          throw new Error('File is outside the current workspace.')
        }
        return vscode.window.showTextDocument(vscode.Uri.file(filePath), { preview: false })
      }
      case 'selectTheme':
        // Native selection waits for the user; acknowledge opening, not selection completion.
        void vscode.commands
          .executeCommand('workbench.action.selectTheme')
          .then(undefined, (error) => {
            const detail = error instanceof Error ? error.message : String(error)
            output.appendLine(`Color theme picker failed: ${detail}`)
            void vscode.window.showErrorMessage(`Could not open the color theme picker: ${detail}`)
          })
        return
      case 'browseThemeExtensions':
        return vscode.commands.executeCommand('workbench.extensions.search', 'category:themes')
      case 'saveAll':
        if (!(await vscode.workspace.saveAll(true))) {
          throw new Error('Some files were not saved.')
        }
        return assertClean()
      case 'settleAutoSave':
        return settleAutoSave()
      case 'assertClean':
        return assertClean()
      default:
        throw new Error('Unsupported Tavro workbench command.')
    }
  }
  const connect = () => {
    if (disposed) {
      return
    }
    const connection = new WebSocket(address)
    socket = connection
    connection.addEventListener('open', () => {
      output.appendLine('Connected to the owning Tavro window.')
      reportState()
      void showConversations().then(undefined, (error) => {
        output.appendLine(`Could not open Tavro conversations: ${String(error)}`)
        void vscode.window.showErrorMessage(`Could not open Tavro conversations: ${String(error)}`)
      })
    })
    connection.addEventListener('message', async (event) => {
      let message
      try {
        if (typeof event.data !== 'string' || event.data.length > MAX_MESSAGE_BYTES) {
          throw new Error('Invalid bridge message size.')
        }
        message = JSON.parse(event.data)
        if (
          message?.type !== 'command' ||
          typeof message.id !== 'string' ||
          message.id.length > 128
        ) {
          throw new Error('Invalid bridge command.')
        }
        await execute(message.command)
        if (connection.readyState === WebSocket.OPEN) {
          reportState()
          connection.send(JSON.stringify({ type: 'reply', id: message.id, ok: true }))
        }
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error)
        output.appendLine(`Command failed: ${detail}`)
        if (typeof message?.id === 'string' && connection.readyState === WebSocket.OPEN) {
          connection.send(
            JSON.stringify({ type: 'reply', id: message.id, ok: false, error: detail })
          )
        }
      }
    })
    connection.addEventListener('error', () =>
      output.appendLine('Workbench bridge connection failed.')
    )
    connection.addEventListener('close', () => {
      output.appendLine('Workbench bridge disconnected; Tavro will protect unsaved state.')
      if (!disposed) {
        reconnect = setTimeout(connect, RECONNECT_DELAY_MS)
      }
    })
  }
  context.subscriptions.push(
    output,
    conversations,
    vscode.commands.registerCommand('workbench.action.files.openFolder', openFolder),
    vscode.workspace.onDidOpenTextDocument(reportState),
    vscode.workspace.onDidChangeTextDocument(reportState),
    vscode.workspace.onDidSaveTextDocument(reportState),
    vscode.workspace.onDidCloseTextDocument(reportState),
    vscode.workspace.onDidOpenNotebookDocument(reportState),
    vscode.workspace.onDidChangeNotebookDocument(reportState),
    vscode.workspace.onDidSaveNotebookDocument(reportState),
    vscode.workspace.onDidCloseNotebookDocument(reportState),
    vscode.workspace.onDidChangeWorkspaceFolders(reportState),
    vscode.window.tabGroups.onDidChangeTabs(reportState),
    {
      dispose() {
        disposed = true
        for (const notify of autoSaveWaiters) {
          notify(true)
        }
        clearTimeout(reconnect)
        socket?.close()
      }
    }
  )
  connect()
}

module.exports = { activate }
