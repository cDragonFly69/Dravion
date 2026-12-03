import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { AUTH, ORG, USER, VERIFIER, exchange, open } from './session-fixture.mjs'

const OTHER = { id: 'workos-b', email: 'one@example.test' }
const SERVER = {
  ...AUTH,
  clientId: 'tavro-server',
  machineLabel: 'My laptop',
  machinePlatform: 'macos',
  previousEmail: 'previous@example.test',
  linkedBotNames: ['Tavro helper']
}
const BASE = 'https://login.example.test/v1/server-sign-in/verify'
const SERVER_REDIRECT = 'https://login.example.test/v1/desktop/auth/server-sign-in/code'

test('each desktop code binds every PKCE exchange field and one verified upstream account', (t) => {
  const { store } = open(t)
  store.syncIdentity(USER, [ORG])
  store.syncIdentity(OTHER, [])
  const code = store.issueCode(USER.id, AUTH)
  const args = { ...AUTH, code, codeVerifier: VERIFIER }
  for (const delta of [
    { codeVerifier: 'd'.repeat(43) },
    { state: 'other' },
    { nonce: 'other' },
    { redirectUri: 'http://127.0.0.1:12345/auth/callback' },
    { localProfileId: 'other-profile' }
  ]) {
    assert.throws(() => store.exchangeCode({ ...args, ...delta }), { code: 'invalid_grant' })
  }
  const a = store.exchangeCode(args)
  assert.throws(() => store.exchangeCode(args), { code: 'invalid_grant' })
  assert.equal(a.cloud.userId, USER.id)
  assert.deepEqual(a.organizations, [ORG])
  const b = exchange(store, OTHER)
  assert.equal(b.cloud.userId, OTHER.id)
  assert.notEqual(a.cloud.cloudProfileId, b.cloud.cloudProfileId)
  assert.equal(a.cloud.cloudProfileId, exchange(store).cloud.cloudProfileId)
})

test('identity updates remove stale membership and preserve existing data on invalid upstream input', (t) => {
  const { store } = open(t)
  store.syncIdentity(USER, [ORG])
  const a = exchange(store)
  assert.equal(store.selectOrg(a.accessToken, ORG.orgId).cloud.activeOrgId, ORG.orgId)
  assert.throws(() => store.syncIdentity(USER, [{ ...ORG, name: '' }]), { code: 'invalid_request' })
  assert.deepEqual(store.authenticate(a.accessToken).organizations, [ORG])
  store.syncIdentity({ ...USER, email: 'new@example.test' }, [])
  assert.equal(store.authenticate(a.accessToken).cloud.email, 'new@example.test')
  assert.equal(store.authenticate(a.accessToken).cloud.activeOrgId, undefined)
  assert.throws(() => store.selectOrg(a.accessToken, ORG.orgId), { status: 403 })
})

test('creating an independent profile requires both current tokens from the same family', (t) => {
  const { store } = open(t)
  store.syncIdentity(USER, [ORG])
  store.syncIdentity(OTHER, [])
  const a = exchange(store)
  const b = exchange(store, OTHER)
  assert.throws(() => store.createProfile(a.accessToken, b.refreshToken, {}), { status: 401 })
  assert.throws(() => store.createProfile(b.accessToken, b.refreshToken, { orgId: ORG.orgId }), {
    status: 403
  })
  const second = store.createProfile(a.accessToken, a.refreshToken, {
    name: 'My profile',
    orgId: ORG.orgId
  })
  assert.notEqual(second.cloud.cloudProfileId, a.cloud.cloudProfileId)
  assert.equal(second.cloud.activeOrgId, ORG.orgId)
  assert.throws(() => store.logout(second.accessToken, a.refreshToken), { status: 401 })
  store.logout(second.accessToken, second.refreshToken)
  assert.throws(() => store.refresh(second.refreshToken), { code: 'invalid_refresh_token' })
  assert.equal(store.authenticate(a.accessToken).cloud.userId, USER.id)
})

test('rotation survives a lost response and restart; replay revokes only its family and secrets are hashed at rest', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'tavro-auth-grants-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const filename = join(dir, 'auth.sqlite')
  const first = open(t, filename)
  first.store.syncIdentity(USER, [])
  const a = exchange(first.store)
  const independent = exchange(first.store)
  const child = first.store.refresh(a.refreshToken)
  const second = open(t, filename)
  assert.equal(second.store.refreshSubject(a.refreshToken), USER.id)
  assert.equal(second.store.refreshSubject(child.refreshToken), USER.id)
  assert.throws(() => second.store.refreshSubject(undefined), {
    status: 401,
    code: 'invalid_refresh_token'
  })
  assert.deepEqual(second.store.refresh(a.refreshToken), child)
  assert.throws(() => first.store.authenticate(a.accessToken), { code: 'invalid_access_token' })
  second.advance(60_001)
  assert.throws(() => second.store.refresh(a.refreshToken), { code: 'invalid_refresh_token' })
  assert.throws(() => first.store.authenticate(child.accessToken), { code: 'invalid_access_token' })
  assert.throws(() => first.store.refresh(child.refreshToken), { code: 'invalid_refresh_token' })
  assert.throws(() => first.store.refreshSubject(a.refreshToken), { code: 'invalid_refresh_token' })
  assert.equal(first.store.authenticate(independent.accessToken).cloud.userId, USER.id)
  for (const file of readdirSync(dir)) {
    const data = readFileSync(join(dir, file))
    for (const token of [a.accessToken, a.refreshToken, child.accessToken, child.refreshToken]) {
      assert.equal(data.includes(token), false)
    }
  }
})

test('server approval is bound to a request, actual identity, and claim token; only one poll issues a PKCE code', (t) => {
  const { store } = open(t)
  store.syncIdentity(USER, [])
  const request = store.createServerRequest(SERVER, BASE, SERVER_REDIRECT)
  const claim = { requestId: request.requestId, claimToken: request.claimToken }
  assert.match(request.userCode, /^[A-Z0-9]{4}-[A-Z0-9]{4}$/)
  assert.equal(new URL(request.verificationUrl).searchParams.get('user_code'), request.userCode)
  assert.equal(request.verificationUrl.includes(claim.claimToken), false)
  assert.deepEqual(store.getServerRequest(request.userCode), {
    requestId: request.requestId,
    userCode: request.userCode,
    machineLabel: SERVER.machineLabel,
    machinePlatform: 'macos',
    previousEmail: SERVER.previousEmail,
    linkedBotNames: SERVER.linkedBotNames
  })
  assert.throws(() => store.pollServerRequest({ ...claim, claimToken: 'wrong' }), { status: 404 })
  assert.throws(() => store.closeServerRequest({ ...claim, claimToken: 'wrong' }), { status: 404 })
  assert.deepEqual(store.pollServerRequest(claim), { status: 'pending' })
  assert.deepEqual(store.pollServerRequest(claim), { status: 'slow_down', intervalSeconds: 10 })
  const approve = {
    requestId: request.requestId,
    userCode: request.userCode,
    userId: USER.id,
    approved: true
  }
  assert.throws(() => store.decideServerRequest({ ...approve, requestId: 'other' }), {
    status: 404
  })
  store.decideServerRequest(approve)
  assert.throws(() => store.decideServerRequest(approve), { status: 404 })
  const result = store.pollServerRequest(claim)
  assert.equal(result.status, 'approved')
  assert.equal(result.redirectUri, SERVER_REDIRECT)
  assert.deepEqual(store.pollServerRequest(claim), { status: 'expired' })
  const identity = store.exchangeCode({
    ...AUTH,
    code: result.code,
    redirectUri: result.redirectUri,
    codeVerifier: VERIFIER
  })
  assert.equal(identity.cloud.userId, USER.id)
})

test('a closed, denied, or expired server request cannot authorize a host', (t) => {
  const { store, advance } = open(t)
  store.syncIdentity(USER, [])
  const create = () => store.createServerRequest(SERVER, BASE, SERVER_REDIRECT)
  const canceled = create(),
    denied = create(),
    expired = create()
  store.closeServerRequest(canceled)
  store.decideServerRequest({ ...denied, userId: USER.id, approved: false })
  assert.deepEqual(store.pollServerRequest(canceled), { status: 'expired' })
  assert.deepEqual(store.pollServerRequest(denied), { status: 'denied' })
  assert.throws(() => store.decideServerRequest({ ...canceled, userId: USER.id, approved: true }), {
    status: 404
  })
  const code = store.issueCode(USER.id, AUTH)
  advance(10 * 60_000)
  assert.deepEqual(store.pollServerRequest(expired), { status: 'expired' })
  assert.throws(() => store.exchangeCode({ ...AUTH, code, codeVerifier: VERIFIER }), {
    code: 'invalid_grant'
  })
})

test('browser grants survive restart and only the intended handler can redeem each ticket once', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'tavro-auth-browser-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const filename = join(dir, 'auth.sqlite')
  const first = open(t, filename)
  const value = { state: 'opaque-browser-state', machine: 'build-host' }
  const pending = first.store.putBrowserGrant('upstream', value)
  const expiring = first.store.putBrowserGrant('consent', value, 500)
  const second = open(t, filename)
  const invalid = { status: 400, code: 'invalid_browser_grant' }
  assert.throws(() => second.store.takeBrowserGrant('consent', pending), invalid)
  assert.deepEqual(second.store.takeBrowserGrant('upstream', pending), value)
  assert.throws(() => first.store.takeBrowserGrant('upstream', pending), invalid)
  second.advance(500)
  assert.throws(() => second.store.takeBrowserGrant('consent', expiring), invalid)
  second.store.putBrowserGrant('upstream', value)
  assert.throws(() => first.store.takeBrowserGrant('consent', expiring), invalid)
  for (const file of readdirSync(dir)) {
    const bytes = readFileSync(join(dir, file))
    assert.equal(bytes.includes(pending), false)
    assert.equal(bytes.includes(expiring), false)
  }
})

test('a matching current or rotated token pair signs out after access expiry without affecting other sessions', (t) => {
  const { store, advance } = open(t)
  store.syncIdentity(USER, [])
  const stale = exchange(store)
  const other = exchange(store)
  const rotated = store.refresh(stale.refreshToken)
  const independent = store.refresh(other.refreshToken)
  advance(16 * 60_000)
  const rejected = { status: 401, code: 'invalid_refresh_token' }
  assert.throws(() => store.logout(stale.accessToken, other.refreshToken), rejected)
  assert.throws(() => store.logout(stale.accessToken, rotated.refreshToken), rejected)
  store.logout(stale.accessToken, stale.refreshToken)
  assert.throws(() => store.refresh(rotated.refreshToken), rejected)
  store.logout(independent.accessToken, independent.refreshToken)
  assert.throws(() => store.refresh(independent.refreshToken), rejected)
})

test('upstream revocation invalidates console grants, refresh families, unclaimed approvals, and desktop codes only for that account', (t) => {
  const { store } = open(t)
  store.syncIdentity(USER, [ORG])
  store.syncIdentity(OTHER, [])
  const session = exchange(store)
  const second = store.createProfile(session.accessToken, session.refreshToken)
  const other = exchange(store, OTHER)
  const family = store.consoleSession(session.accessToken)
  const fresh = store.refresh(session.refreshToken)
  assert.equal(store.consoleSession(fresh.accessToken), family)
  assert.equal(store.readConsoleSession(family).cloud.userId, USER.id)
  const code = store.issueCode(USER.id, AUTH)
  const request = store.createServerRequest(SERVER, BASE, SERVER_REDIRECT)
  const approval = store.putBrowserGrant('approval', {
    userId: USER.id,
    requestId: request.requestId
  })
  store.decideServerRequest({ ...request, userId: USER.id, approved: true })
  store.revokeUserSessions(USER.id)
  assert.throws(() => store.readConsoleSession(family), { status: 401 })
  assert.throws(() => store.refresh(fresh.refreshToken), { code: 'invalid_refresh_token' })
  assert.throws(() => store.authenticate(second.accessToken), { code: 'invalid_access_token' })
  assert.throws(() => store.exchangeCode({ ...AUTH, code, codeVerifier: VERIFIER }), {
    code: 'invalid_grant'
  })
  assert.throws(() => store.takeBrowserGrant('approval', approval), {
    code: 'invalid_browser_grant'
  })
  assert.deepEqual(store.pollServerRequest(request), { status: 'expired' })
  assert.equal(store.authenticate(other.accessToken).cloud.userId, OTHER.id)
})
