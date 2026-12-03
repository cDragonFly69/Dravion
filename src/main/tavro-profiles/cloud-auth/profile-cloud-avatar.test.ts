import { afterEach, expect, it, vi } from 'vitest'
import type { TavroCloudSession } from '../cloud-session/profile-cloud-session-store'
import { getTavroCloudAuthConfig } from './profile-cloud-auth-config'
import {
  createTavroCloudProfile,
  exchangeTavroCloudAuthCode,
  refreshTavroCloudCapabilities,
  refreshTavroCloudSession,
  selectTavroCloudOrg
} from './profile-cloud-client'

const configState = getTavroCloudAuthConfig(
  { TAVRO_CLOUD_API_URL: 'https://auth.example.test', TAVRO_CLOUD_CLIENT_ID: 'tavro-desktop' },
  false
)
if (!configState.configured) {
  throw new Error('Missing fixture config')
}
const { config } = configState
const session: TavroCloudSession = {
  accessToken: 'fixture-access',
  refreshToken: 'fixture-refresh',
  expiresAt: 10_000,
  capabilities: { flags: {}, refreshedAt: 1 }
}
const code = {
  code: 'fixture-code',
  codeVerifier: 'fixture-verifier',
  nonce: 'fixture-nonce',
  redirectUri: 'http://127.0.0.1/callback',
  state: 'fixture-state',
  localProfileId: 'fixture-local'
}

function answerWithAvatar(avatarUrl: unknown): void {
  vi.stubGlobal('fetch', async () =>
    Response.json({
      ...session,
      cloud: {
        cloudProfileId: 'fixture-profile',
        userId: 'fixture-user',
        email: 'member@example.test',
        displayName: 'Fixture Member',
        avatarUrl,
        linkedAt: 1
      }
    })
  )
}

afterEach(() => vi.unstubAllGlobals())

it('preserves a safe account avatar through every cloud profile response', async () => {
  answerWithAvatar(' https://CDN.EXAMPLE.TEST/account/avatar?size=80 ')

  const replies = await Promise.all([
    exchangeTavroCloudAuthCode(config, code),
    refreshTavroCloudSession(config, session),
    createTavroCloudProfile(config, session, {}),
    refreshTavroCloudCapabilities(config, session),
    selectTavroCloudOrg(config, session, 'fixture-org')
  ])

  for (const reply of replies) {
    expect(reply.cloud).toEqual({
      authOrigin: 'https://auth.example.test',
      cloudProfileId: 'fixture-profile',
      userId: 'fixture-user',
      email: 'member@example.test',
      displayName: 'Fixture Member',
      avatarUrl: 'https://cdn.example.test/account/avatar?size=80',
      activeOrgId: undefined,
      activeOrgName: undefined,
      linkedAt: 1
    })
  }
})

it.each([
  ['missing', undefined],
  ['null', null],
  ['blank', '   '],
  ['non-string', { url: 'https://cdn.example.test/avatar' }],
  ['malformed', 'https://'],
  ['relative', '/avatar.png'],
  ['HTTP', 'http://cdn.example.test/avatar.png'],
  ['script', 'javascript:alert(1)'],
  ['data', 'data:image/png;base64,fixture'],
  ['local file', 'file:///fixture/avatar.png'],
  ['username', 'https://member@cdn.example.test/avatar.png'],
  ['password', 'https://:fixture@cdn.example.test/avatar.png'],
  ['oversized', `https://cdn.example.test/${'a'.repeat(2048)}`]
])('omits a %s avatar without rejecting the sign-in', async (_label, avatarUrl) => {
  answerWithAvatar(avatarUrl)

  const reply = await exchangeTavroCloudAuthCode(config, code)

  expect(reply.cloud.avatarUrl).toBeUndefined()
  expect(reply.cloud.userId).toBe('fixture-user')
  expect(reply.accessToken).toBe('fixture-access')
})

it('accepts legacy capability replies that omit profile metadata', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ capabilities: session.capabilities }))

  const reply = await refreshTavroCloudCapabilities(config, session)

  expect(reply).toEqual({
    cloud: undefined,
    organizations: undefined,
    capabilities: { flags: {}, refreshedAt: 1 }
  })
})
