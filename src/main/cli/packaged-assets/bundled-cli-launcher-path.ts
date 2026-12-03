import { join } from 'node:path'

// Tavro avoids GNOME's /usr/bin/orca command on Linux.
export const LINUX_CLI_COMMAND_NAME = 'tavro-ide'

// Keep path-only callers independent of cli-installer's Electron dependency.
export function getBundledLauncherPath(
  platform: NodeJS.Platform,
  resourcesPath: string
): string | null {
  if (platform === 'darwin') {
    return join(resourcesPath, 'bin', 'tavro')
  }
  if (platform === 'linux') {
    return join(resourcesPath, 'bin', LINUX_CLI_COMMAND_NAME)
  }
  if (platform === 'win32') {
    return join(resourcesPath, 'bin', 'tavro.exe')
  }
  return null
}
