import type { TavroCloudTeamPolicy } from './tavro-cloud-team-policy'

export type TavroCloudCapabilityFlags = Record<string, boolean>

export type TavroCloudCapabilities = {
  flags: TavroCloudCapabilityFlags
  refreshedAt: number
  teamPolicy?: TavroCloudTeamPolicy
  /** The web console's https origin, as auth advertises it (its ticket URLs land there). */
  consoleOrigin?: string
}
