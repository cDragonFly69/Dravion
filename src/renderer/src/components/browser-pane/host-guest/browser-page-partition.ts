import type { BrowserSessionProfile } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { TAVRO_BROWSER_PARTITION } from '../../../../../shared/browser/browser-session-partition'
import { getTavroProfileBrowserDefaultPartition } from '../../../../../shared/tavro-profiles/tavro-profiles'
import { unadmittedBrowserPartition } from '../../../../../shared/browser/profiles/browser-profile-scope'

export function resolveBrowserPagePartition({
  sessionProfileId,
  sessionPartition,
  localProfiles,
  mirroredProfiles,
  activeTavroProfileId
}: {
  sessionProfileId: string | null
  sessionPartition: string | null
  localProfiles: readonly BrowserSessionProfile[] | undefined
  mirroredProfiles: readonly BrowserSessionProfile[]
  activeTavroProfileId: string | null
}): string {
  const browserSessionProfiles = localProfiles ?? mirroredProfiles
  const fallbackBrowserPartition = activeTavroProfileId
    ? getTavroProfileBrowserDefaultPartition(activeTavroProfileId)
    : null
  const defaultSessionProfile = browserSessionProfiles.find((p) => p.id === 'default') ?? null
  const sessionProfile = sessionProfileId
    ? (browserSessionProfiles.find((p) => p.id === sessionProfileId) ?? null)
    : defaultSessionProfile
  if (sessionPartition) {
    return sessionPartition
  }
  // A deleted profile must not fall back to Default's cookie jar.
  if (sessionProfileId && !sessionProfile && localProfiles) {
    return unadmittedBrowserPartition(sessionProfileId)
  }
  return (
    sessionProfile?.partition ??
    defaultSessionProfile?.partition ??
    fallbackBrowserPartition ??
    TAVRO_BROWSER_PARTITION
  )
}
