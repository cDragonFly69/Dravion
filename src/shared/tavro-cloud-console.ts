// The Tavro web console, where team and admin settings are managed. The desktop only links to it;
// main opens the page in the system browser through a single-use ticket URL from auth.
import type { TavroProfileAuthStatus } from './tavro-profiles/tavro-profiles'

/** The capability auth sets for accounts that can use the web console. */
export const TAVRO_CLOUD_CONSOLE_CAPABILITY = 'billing'

const TAVRO_CLOUD_CONSOLE_SECTIONS = ['home'] as const
export type TavroCloudConsoleSection = (typeof TAVRO_CLOUD_CONSOLE_SECTIONS)[number]

export type TavroCloudConsoleOpenArgs = { section: TavroCloudConsoleSection }

export type TavroCloudConsoleOpenResult =
  /** `ticketError`: a signed-in desktop's ticket failed or pointed off the allowed origins. */
  | { status: 'opened'; signedIn: boolean; ticketError?: 'failed' | 'rejected' }
  | { status: 'unconfigured' }
  | { status: 'failed'; error: string }

export function isTavroCloudConsoleSection(value: unknown): value is TavroCloudConsoleSection {
  return TAVRO_CLOUD_CONSOLE_SECTIONS.some((section) => section === value)
}

/** UI only: the console re-checks access server side. */
export function isTavroCloudConsoleAvailable(auth: TavroProfileAuthStatus | null): boolean {
  return (
    auth?.state === 'connected' && auth.capabilities?.flags[TAVRO_CLOUD_CONSOLE_CAPABILITY] === true
  )
}
