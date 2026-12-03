import { BrowserWindow } from 'electron'
import {
  TAVRO_PROFILE_AUTH_STATUS_CHANGED_CHANNEL,
  TAVRO_PROFILE_SIGN_IN_PROGRESS_CHANGED_CHANNEL,
  type TavroCloudSignInProgress
} from '../../../shared/tavro-profiles/tavro-profiles'
import {
  getActiveTeamCapabilities,
  onTeamCapabilitiesInvalidated
} from '../../tavro-profiles/cloud-auth/active-team-capabilities'

function broadcast(channel: string, ...args: unknown[]): void {
  for (const window of BrowserWindow.getAllWindows()) {
    if (window.isDestroyed()) {
      continue
    }
    try {
      window.webContents.send(channel, ...args)
    } catch {
      // A renderer can disappear between isDestroyed() and send().
    }
  }
}

export function broadcastTavroProfileAuthStatusChanged(): void {
  broadcast(TAVRO_PROFILE_AUTH_STATUS_CHANGED_CHANNEL)
}

export function broadcastTeamPolicyChanges(): void {
  const snapshot = (): string | undefined => {
    const team = getActiveTeamCapabilities()
    return team && JSON.stringify([team.teamPolicy, team.flags])
  }
  let previous = snapshot()
  onTeamCapabilitiesInvalidated(() => {
    const next = snapshot()
    if (next !== previous) {
      previous = next
      broadcastTavroProfileAuthStatusChanged()
    }
  })
}

export function broadcastTavroProfileSignInProgressChanged(
  progress: TavroCloudSignInProgress | null
): void {
  broadcast(TAVRO_PROFILE_SIGN_IN_PROGRESS_CHANGED_CHANNEL, progress)
}
