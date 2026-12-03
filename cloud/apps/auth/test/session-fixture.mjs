import { createHash } from 'node:crypto'
import { SessionStore } from '../src/session-store.mjs'

export const USER = { id: 'workos-a', email: 'one@example.test', displayName: 'Test user' }
export const ORG = { orgId: 'org-1', name: 'Alpha', role: 'member' }
export const VERIFIER = 'c'.repeat(43)
export const AUTH = {
  clientId: 'tavro-desktop',
  codeChallengeMethod: 'S256',
  codeChallenge: createHash('sha256').update(VERIFIER).digest('base64url'),
  state: 'test-state',
  nonce: 'test-nonce',
  localProfileId: 'local-default',
  redirectUri: 'http://127.0.0.1:55555/auth/callback'
}

export function open(t, filename = ':memory:', initialTime = 1_800_000_000_000) {
  let time = initialTime
  const now = () => time
  const store = new SessionStore({
    filename,
    sessionKey: 'test-only-session-derivation-key-32-bytes',
    now
  })
  t.after(() => store.close())
  return {
    store,
    now,
    advance(ms) {
      time += ms
    }
  }
}

export function exchange(store, user = USER) {
  const code = store.issueCode(user.id, AUTH)
  return store.exchangeCode({ ...AUTH, code, codeVerifier: VERIFIER })
}
