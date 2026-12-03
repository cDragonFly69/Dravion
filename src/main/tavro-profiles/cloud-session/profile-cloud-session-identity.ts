import type { TavroCloudSession, TavroCloudSessionIdentity } from './profile-cloud-session-store'

/** IDs and legacy unstamped credentials have no authority across issuers. */
export function sessionBelongsToProfile(
  session: Pick<TavroCloudSession, 'identity'>,
  cloud: TavroCloudSessionIdentity | undefined,
  authOrigin: string | undefined
): boolean {
  return Boolean(
    authOrigin &&
    cloud &&
    session.identity &&
    cloud.authOrigin === authOrigin &&
    session.identity.authOrigin === authOrigin &&
    session.identity.userId === cloud.userId &&
    session.identity.cloudProfileId === cloud.cloudProfileId
  )
}
