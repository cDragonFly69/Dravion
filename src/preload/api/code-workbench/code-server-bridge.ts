import { ipcRenderer, type IpcRendererEvent } from 'electron'
import type { CodeServerApi, CodeServerState } from '../../../shared/code-workbench/code-server-api'

export const codeServerApi: CodeServerApi = {
  open: (input) => ipcRenderer.invoke('codeServer:open', input),
  recover: (sessionId) => ipcRenderer.invoke('codeServer:recover', sessionId),
  command: (sessionId, command) => ipcRenderer.invoke('codeServer:command', sessionId, command),
  close: (sessionId) => ipcRenderer.invoke('codeServer:close', sessionId),
  onStateChanged: (listener) => {
    const receive = (_event: IpcRendererEvent, state: CodeServerState): void => listener(state)
    ipcRenderer.on('codeServer:stateChanged', receive)
    return () => ipcRenderer.removeListener('codeServer:stateChanged', receive)
  },
  onOpenFolderRequested: (listener) => {
    const receive = (
      _event: IpcRendererEvent,
      request: { sessionId: string; path: string }
    ): void => listener(request)
    ipcRenderer.on('codeServer:open-folder-requested', receive)
    return () => ipcRenderer.removeListener('codeServer:open-folder-requested', receive)
  }
}
