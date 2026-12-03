import { app } from 'electron'
import { join } from 'node:path'

let tavroProfileDirectory: string | null = null

/** Browser profile ids repeat across Tavro profiles ("default"), so their extension data lives per Tavro profile. */
export function configureBrowserExtensionProfileDataDirectory(profileDirectory: string): void {
  tavroProfileDirectory = profileDirectory
}

/** Root of the per-browser-profile extension stores (sync storage, grants and state, DNR). */
export function getBrowserExtensionProfileDataDirectory(): string {
  return join(tavroProfileDirectory ?? app.getPath('userData'), 'browser-extensions')
}
