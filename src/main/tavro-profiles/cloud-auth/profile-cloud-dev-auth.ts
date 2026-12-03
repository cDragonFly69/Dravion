import { randomUUID } from 'node:crypto'
import type {
  TavroCloudCapabilities,
  TavroCloudOrgSummary
} from '../../../shared/tavro-profiles/tavro-profiles'
import type { TavroCloudSessionExchangeResponse } from '../cloud-session/profile-cloud-session-exchange'
import { DEV_TAVRO_SESSION_ORIGIN } from './profile-cloud-auth-config'

const DEV_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000

function cleanEnvString(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim()
  return trimmed || fallback
}

function defaultDevOrganizations(): TavroCloudOrgSummary[] {
  return [
    { orgId: 'dev-personal', name: 'Personal', role: 'Owner' },
    { orgId: 'dev-acme', name: 'Acme Dev', role: 'Admin' }
  ]
}

function devCapabilities(): TavroCloudCapabilities {
  return {
    flags: {
      share: true,
      team: true,
      'share.create': true,
      'share.manage': true,
      'relay.use': true,
      'team.member': true,
      'enterprise.sso': true
    },
    refreshedAt: Date.now()
  }
}

function devToken(prefix: string): string {
  return `${prefix}-${randomUUID()}`
}

export function createDevTavroCloudSession(
  args: {
    localProfileId?: string
    cloudProfileId?: string
    orgId?: string
  } = {}
): TavroCloudSessionExchangeResponse {
  const organizations = defaultDevOrganizations()
  const selectedOrg = organizations.find((organization) => organization.orgId === args.orgId)
  const cloudProfileId =
    args.cloudProfileId ??
    (args.localProfileId ? `dev-cloud-${args.localProfileId}` : `dev-cloud-${randomUUID()}`)

  return {
    accessToken: devToken('dev-access'),
    refreshToken: devToken('dev-refresh'),
    expiresAt: Date.now() + DEV_SESSION_TTL_MS,
    cloud: {
      authOrigin: DEV_TAVRO_SESSION_ORIGIN,
      cloudProfileId,
      userId: cleanEnvString(process.env.TAVRO_CLOUD_DEV_USER_ID, 'dev-user'),
      email: cleanEnvString(process.env.TAVRO_CLOUD_DEV_EMAIL, 'dev@tavro.local'),
      displayName: cleanEnvString(process.env.TAVRO_CLOUD_DEV_DISPLAY_NAME, 'Tavro Dev'),
      activeOrgId: selectedOrg?.orgId,
      activeOrgName: selectedOrg?.name,
      linkedAt: Date.now()
    },
    organizations,
    capabilities: devCapabilities()
  }
}
