import { ipcMain, type WebContents } from 'electron'

const CHANNEL = 'ui:setCodeWorkbenchActive'

export function installCodeWorkbenchFocus(webContents: WebContents) {
  let active = false
  const receive = (event: Electron.IpcMainEvent, value: unknown): void => {
    if (event.sender === webContents && event.senderFrame === webContents.mainFrame) {
      active = value === true
    }
  }
  ipcMain.on(CHANNEL, receive)
  return {
    isActive: () => active,
    reset: () => {
      active = false
    },
    dispose: () => {
      active = false
      ipcMain.removeListener(CHANNEL, receive)
    }
  }
}
