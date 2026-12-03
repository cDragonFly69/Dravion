// Opens the web console in the system browser through a single-use ticket URL from auth, so the
// browser lands signed in; on any failure the console opens without one and asks for a sign-in.
// The ticket is never logged or kept.
import { tavroCloudOrigin } from '../../../shared/product/tavro-cloud-origin'
import type {
  TavroCloudConsoleOpenResult,
  TavroCloudConsoleSection
} from '../../../shared/tavro-cloud-console'
import {
  getTavroCloudAuthConfig,
  isTavroCloudDevAuthEnabled,
  isPackagedTavroBuild,
  type TavroCloudAuthConfig
} from '../cloud-auth/profile-cloud-auth-config'
import { TavroCloudRequestError } from '../cloud-auth/profile-cloud-client'
import type { TavroCloudSession } from '../cloud-session/profile-cloud-session-store'
import { runWithFreshTavroCloudSession } from '../cloud-session/profile-cloud-session-refresh'
import { ensureActiveTavroProfile, type ActiveTavroProfileState } from '../profile-index-store'

// Body `{ page?, orgId? }`, answer `{ url, expiresAt }` (tavro-cloud apps/auth console-ticket-route.ts).
export const CLOUD_CONSOLE_TICKET_PATH = '/v1/desktop/console/ticket'
const CLOUD_CONSOLE_TICKET_TIMEOUT_MS = 8_000

/** Installed builds discover the console through the Tavro auth service. */
export function cloudConsoleOrigin(
  config: Pick<TavroCloudAuthConfig, 'apiBaseUrl'>,
  env: NodeJS.ProcessEnv,
  allowLocalOverride: boolean
): string {
  const override = allowLocalOverride ? tavroCloudOrigin(env.TAVRO_CLOUD_CONSOLE_URL, true) : null
  return override ?? new URL(config.apiBaseUrl).origin
}

/** Auth's URL as-is, or null unless it is plain http(s) on an allowed origin. */
export function acceptedTicketUrl(
  value: unknown,
  allowedOrigins: readonly string[]
): string | null {
  if (typeof value !== 'string') {
    return null
  }
  try {
    const url = new URL(value)
    const web = url.protocol === 'https:' || url.protocol === 'http:'
    return web && !url.username && !url.password && allowedOrigins.includes(url.origin)
      ? value
      : null
  } catch {
    return null
  }
}

async function requestCloudConsoleTicket(
  config: Pick<TavroCloudAuthConfig, 'apiBaseUrl'>,
  session: Pick<TavroCloudSession, 'accessToken'>,
  body: { page: TavroCloudConsoleSection; orgId?: string },
  fetchImpl: typeof fetch
): Promise<unknown> {
  const response = await fetchImpl(new URL(CLOUD_CONSOLE_TICKET_PATH, `${config.apiBaseUrl}/`), {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${session.accessToken}` },
    body: JSON.stringify(body),
    // Never follow a redirect with the access token attached.
    redirect: 'error',
    signal: AbortSignal.timeout(CLOUD_CONSOLE_TICKET_TIMEOUT_MS)
  })
  if (!response.ok) {
    throw new TavroCloudRequestError(response.status)
  }
  const answer: unknown = await response.json().catch(() => null)
  return typeof answer === 'object' && answer !== null && 'url' in answer ? answer.url : null
}

type MintedTicket = { url: unknown; consoleOrigin: string | null; attempted: boolean }

async function mintTicket(
  config: TavroCloudAuthConfig,
  active: ActiveTavroProfileState,
  userDataPath: string,
  section: TavroCloudConsoleSection,
  fetchImpl: typeof fetch
): Promise<MintedTicket> {
  if (isTavroCloudDevAuthEnabled() || !active.profile.cloud) {
    return { url: null, consoleOrigin: null, attempted: false }
  }
  const orgId = active.profile.cloud.activeOrgId
  let consoleOrigin: string | null = null
  const result = await runWithFreshTavroCloudSession(config, active, userDataPath, (session) => {
    consoleOrigin = tavroCloudOrigin(session.capabilities.consoleOrigin)
    return requestCloudConsoleTicket(
      config,
      session,
      { page: section, ...(orgId ? { orgId } : {}) },
      fetchImpl
    )
  }).catch(() => null)
  return { url: result?.status === 'ok' ? result.value : null, consoleOrigin, attempted: true }
}

export async function openTavroCloudConsole(
  userDataPath: string,
  section: TavroCloudConsoleSection,
  openBrowser: (url: string) => Promise<void>,
  fetchImpl: typeof fetch = fetch
): Promise<TavroCloudConsoleOpenResult> {
  const configState = getTavroCloudAuthConfig()
  if (!configState.configured) {
    return { status: 'unconfigured' }
  }
  const { config } = configState
  const configured = cloudConsoleOrigin(config, process.env, !isPackagedTavroBuild())
  // One profile index read per click, like the other account actions.
  const active = ensureActiveTavroProfile(userDataPath)
  const minted = await mintTicket(config, active, userDataPath, section, fetchImpl)
  // Auth's advertised console host is trusted beside the configured one, exact origins only.
  const allowed = [configured, new URL(config.apiBaseUrl).origin]
  if (minted.consoleOrigin) {
    allowed.push(minted.consoleOrigin)
  }
  const ticketUrl = acceptedTicketUrl(minted.url, allowed)
  try {
    await openBrowser(
      ticketUrl ?? new URL('/console', minted.consoleOrigin ?? configured).toString()
    )
  } catch (error) {
    return { status: 'failed', error: error instanceof Error ? error.message : String(error) }
  }
  return {
    status: 'opened',
    signedIn: ticketUrl !== null,
    ...(minted.attempted && ticketUrl === null
      ? { ticketError: minted.url === null ? 'failed' : 'rejected' }
      : {})
  }
}
