import { tavroCloudOrigin } from '../../../shared/product/tavro-cloud-origin'
import { normalizeProfileAvatarUrl } from '../../../shared/tavro-profiles/profile-avatar-url'
import { collectAuthorizedDesktopReport } from './desktop-client-report'
import type {
  TavroCloudCapabilities,
  TavroCloudOrgSummary,
  TavroProfileCloudSummary
} from '../../../shared/tavro-profiles/tavro-profiles'
import {
  TAVRO_CLOUD_TEAM_SETTINGS,
  tavroCloudTeamPolicySchema
} from '../../../shared/tavro-profiles/tavro-cloud-team-policy'
import type { TavroCloudAuthConfig } from './profile-cloud-auth-config'
import type { TavroCloudSession } from '../cloud-session/profile-cloud-session-store'
import type { TavroCloudSessionExchangeResponse } from '../cloud-session/profile-cloud-session-exchange'
import type { TavroCloudAuthorizationCode } from './profile-cloud-pkce'
import { cancelUnreadResponseBody } from '../../lib/unread-response-body'

type ExchangeCodeArgs = TavroCloudAuthorizationCode & { localProfileId: string }

type CreateCloudProfileArgs = {
  orgId?: string
  name?: string
}

type SelectOrgResponse = Pick<
  TavroCloudSessionExchangeResponse,
  'cloud' | 'organizations' | 'capabilities'
>
type CapabilityRefreshResponse = Omit<SelectOrgResponse, 'cloud'> & {
  cloud?: TavroProfileCloudSummary
}

export class TavroCloudRequestError extends Error {
  // Preserve the server error discriminator so callers can distinguish business 4xx outcomes.
  constructor(
    public readonly statusCode: number,
    public readonly errorCode?: string
  ) {
    super(`tavro_cloud_request_failed_${statusCode}`)
    this.name = 'TavroCloudRequestError'
  }
}

function assertString(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new Error(`invalid_tavro_cloud_${field}`)
  }
  const trimmed = value.trim()
  if (!trimmed) {
    throw new Error(`invalid_tavro_cloud_${field}`)
  }
  return trimmed
}

function optionalString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }
  const trimmed = value.trim()
  return trimmed || undefined
}

function assertNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`invalid_tavro_cloud_${field}`)
  }
  return value
}

function normalizeCapabilities(value: unknown): TavroCloudCapabilities {
  if (!value || typeof value !== 'object') {
    return { flags: {}, refreshedAt: Date.now() }
  }
  const record = value as Record<string, unknown>
  const rawFlags = record.flags
  const flags: Record<string, boolean> = {}
  if (rawFlags && typeof rawFlags === 'object' && !Array.isArray(rawFlags)) {
    for (const [key, flag] of Object.entries(rawFlags)) {
      if (typeof flag === 'boolean') {
        flags[key] = flag
      }
    }
  }
  const consoleOrigin =
    typeof record.consoleOrigin === 'string' ? tavroCloudOrigin(record.consoleOrigin) : null
  const teamPolicy =
    flags[TAVRO_CLOUD_TEAM_SETTINGS] === true
      ? tavroCloudTeamPolicySchema.safeParse(record.teamPolicy)
      : undefined
  return {
    flags,
    refreshedAt:
      typeof record.refreshedAt === 'number' && Number.isFinite(record.refreshedAt)
        ? record.refreshedAt
        : Date.now(),
    ...(consoleOrigin ? { consoleOrigin } : {}),
    ...(teamPolicy?.success ? { teamPolicy: teamPolicy.data } : {})
  }
}

function normalizeOrganizations(value: unknown): TavroCloudOrgSummary[] | undefined {
  if (!Array.isArray(value)) {
    return undefined
  }
  const organizations: TavroCloudOrgSummary[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') {
      continue
    }
    const record = item as Record<string, unknown>
    if (typeof record.orgId !== 'string' || typeof record.name !== 'string') {
      continue
    }
    const orgId = record.orgId.trim()
    const name = record.name.trim()
    if (!orgId || !name) {
      continue
    }
    organizations.push({
      orgId,
      name,
      role: typeof record.role === 'string' && record.role.trim() ? record.role.trim() : undefined
    })
  }
  return organizations
}

function normalizeCloudSummary(value: unknown, authOrigin: string): TavroProfileCloudSummary {
  if (!value || typeof value !== 'object') {
    throw new Error('invalid_tavro_cloud_profile')
  }
  const record = value as Record<string, unknown>
  return {
    authOrigin,
    cloudProfileId: assertString(record.cloudProfileId, 'profile_id'),
    userId: assertString(record.userId, 'user_id'),
    email: assertString(record.email, 'email'),
    displayName: optionalString(record.displayName),
    avatarUrl: normalizeProfileAvatarUrl(record.avatarUrl),
    activeOrgId: optionalString(record.activeOrgId),
    activeOrgName: optionalString(record.activeOrgName),
    linkedAt:
      typeof record.linkedAt === 'number' && Number.isFinite(record.linkedAt)
        ? record.linkedAt
        : Date.now()
  }
}

function normalizeSessionResponse(
  value: unknown,
  authOrigin: string
): TavroCloudSessionExchangeResponse {
  if (!value || typeof value !== 'object') {
    throw new Error('invalid_tavro_cloud_session')
  }
  const record = value as Record<string, unknown>
  return {
    accessToken: assertString(record.accessToken, 'access_token'),
    refreshToken: assertString(record.refreshToken, 'refresh_token'),
    expiresAt: assertNumber(record.expiresAt, 'expires_at'),
    cloud: normalizeCloudSummary(record.cloud, authOrigin),
    organizations: normalizeOrganizations(record.organizations),
    capabilities: normalizeCapabilities(record.capabilities)
  }
}

const CLOUD_REQUEST_TIMEOUT_MS = 30_000

// Two attempts plus the replay delay must settle inside the server's 60s rotation grace.
const CLOUD_REFRESH_TIMEOUT_MS = 20_000

type PostJsonOptions = {
  accessToken?: string
  timeoutMs?: number
  reportHeaders?: Record<string, string>
}

// Without an explicit rejection, a rotating credential may already be spent.
export function isAmbiguousCloudRequestFailure(error: unknown): boolean {
  return !(error instanceof TavroCloudRequestError)
}

// Proxies, CDNs and gateways answer with HTML; only the auth server's JSON carries a verdict.
async function readCloudErrorCode(response: Response): Promise<string | undefined> {
  if (!response.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    await cancelUnreadResponseBody(response)
    return undefined
  }
  try {
    const body: unknown = await response.json()
    return body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
      ? body.error
      : undefined
  } catch {
    return undefined
  }
}

async function postJson<T>(url: string, body: unknown, options?: PostJsonOptions): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(options?.accessToken ? { authorization: `Bearer ${options.accessToken}` } : {}),
      ...options?.reportHeaders
    },
    body: JSON.stringify(body),
    // Redirects could leak rotating credentials; timeout bounds renderer IPC waits.
    redirect: 'error',
    signal: AbortSignal.timeout(options?.timeoutMs ?? CLOUD_REQUEST_TIMEOUT_MS)
  })
  if (!response.ok) {
    throw new TavroCloudRequestError(response.status, await readCloudErrorCode(response))
  }
  return (await response.json()) as T
}

export async function exchangeTavroCloudAuthCode(
  config: TavroCloudAuthConfig,
  args: ExchangeCodeArgs
): Promise<TavroCloudSessionExchangeResponse> {
  const { code, codeVerifier, nonce, redirectUri, state, localProfileId } = args
  const response = await postJson(config.sessionEndpoint, {
    code,
    codeVerifier,
    nonce,
    redirectUri,
    state,
    localProfileId
  })
  return normalizeSessionResponse(response, config.apiBaseUrl)
}

export async function refreshTavroCloudCapabilities(
  config: TavroCloudAuthConfig,
  session: TavroCloudSession
): Promise<CapabilityRefreshResponse> {
  const response = await postJson<{
    cloud?: unknown
    organizations?: unknown
    capabilities: unknown
  }>(config.capabilitiesEndpoint, {}, { accessToken: session.accessToken })
  return {
    cloud:
      response.cloud === undefined
        ? undefined
        : normalizeCloudSummary(response.cloud, config.apiBaseUrl),
    organizations: normalizeOrganizations(response.organizations),
    capabilities: normalizeCapabilities(response.capabilities)
  }
}

export async function uploadDesktopReportAfterCapabilityRefresh(
  config: TavroCloudAuthConfig,
  session: TavroCloudSession,
  capabilities: TavroCloudCapabilities
): Promise<void> {
  const reportHeaders = collectAuthorizedDesktopReport(capabilities, session.identity)
  if (reportHeaders) {
    await postJson(
      config.capabilitiesEndpoint,
      {},
      { accessToken: session.accessToken, reportHeaders }
    )
  }
}

export async function refreshTavroCloudSession(
  config: TavroCloudAuthConfig,
  session: TavroCloudSession
): Promise<TavroCloudSessionExchangeResponse> {
  return normalizeSessionResponse(
    await postJson(
      config.refreshEndpoint,
      { refreshToken: session.refreshToken },
      { timeoutMs: CLOUD_REFRESH_TIMEOUT_MS }
    ),
    config.apiBaseUrl
  )
}

export async function createTavroCloudProfile(
  config: TavroCloudAuthConfig,
  session: TavroCloudSession,
  args: CreateCloudProfileArgs
): Promise<TavroCloudSessionExchangeResponse> {
  return normalizeSessionResponse(
    await postJson(
      config.profileEndpoint,
      // The refresh token proves the long-lived sign-in, not just a short-lived access token.
      { orgId: args.orgId, name: args.name, refreshToken: session.refreshToken },
      { accessToken: session.accessToken }
    ),
    config.apiBaseUrl
  )
}

export async function selectTavroCloudOrg(
  config: TavroCloudAuthConfig,
  session: TavroCloudSession,
  orgId: string
): Promise<SelectOrgResponse> {
  const response = await postJson<{
    cloud: unknown
    organizations?: unknown
    capabilities: unknown
  }>(config.orgEndpoint, { orgId }, { accessToken: session.accessToken })
  return {
    cloud: normalizeCloudSummary(response.cloud, config.apiBaseUrl),
    organizations: normalizeOrganizations(response.organizations),
    capabilities: normalizeCapabilities(response.capabilities)
  }
}

export async function revokeTavroCloudSession(
  config: TavroCloudAuthConfig,
  session: TavroCloudSession
): Promise<void> {
  await postJson(
    config.logoutEndpoint,
    { refreshToken: session.refreshToken },
    { accessToken: session.accessToken }
  )
}
