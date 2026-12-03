import { WorkOS } from '@workos-inc/node'
import { AuthStoreError } from './session-store.mjs'
import { activeOrganizations } from './workos-organizations.mjs'

export function createAuthKit({ apiKey, clientId, fetchFn }) {
  const { userManagement: users } = new WorkOS({
    apiKey,
    clientId,
    fetchFn,
    timeout: 8_000,
    maxRetries: 0,
    config: { redirect: 'error' }
  })
  return {
    users,
    begin: (redirectUri) =>
      users.getAuthorizationUrlWithPKCE({
        clientId,
        provider: 'authkit',
        redirectUri,
        screenHint: 'sign-in',
        maxAge: 0
      }),
    async complete(code, codeVerifier) {
      const response = await users.authenticateWithCode({ code, codeVerifier, clientId })
      return response.user
    }
  }
}

/** Only the authenticated WorkOS API is allowed to supply an account or its memberships. */
export async function syncAccount(store, users, userId, authenticatedUser) {
  let user = authenticatedUser
  if (!user) {
    try {
      user = await users.getUser(userId)
    } catch (error) {
      if (error?.status !== 404) {
        throw error
      }
      store.revokeUserSessions(userId)
      throw new AuthStoreError(403, 'account_unavailable')
    }
  }
  if (!user || user.id !== userId || typeof userId !== 'string') {
    throw new AuthStoreError(502, 'invalid_identity_response')
  }
  if (user.emailVerified !== true) {
    store.revokeUserSessions(userId)
    throw new AuthStoreError(403, 'verified_email_required')
  }
  const organizations = await activeOrganizations(users, userId)
  const displayName = user.name || [user.firstName, user.lastName].filter(Boolean).join(' ')
  store.syncIdentity(
    {
      id: userId,
      email: user.email,
      displayName: displayName || undefined,
      avatarUrl: user.profilePictureUrl || undefined
    },
    organizations
  )
}
