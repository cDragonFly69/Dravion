import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createAuthApp } from '../src/app.mjs'
import { createAuthKit } from '../src/authkit.mjs'
import { createCloudTokens } from '../src/cloud-tokens.mjs'
import { SessionStore } from '../src/session-store.mjs'

const ORIGIN = 'https://login.tavro.example.test'
const DESKTOP = '/v1/desktop/auth'
const REQUESTS = '/v1/server-sign-in/requests'
const REDIRECT = 'http://127.0.0.1:54123/auth/callback'
const consoleService = { origin: 'https://console.tavro.example.test', secret: 'test-console-only' }
const nonce = () => randomBytes(32).toString('base64url')
const digest = (value) => createHash('sha256').update(value).digest('base64url')

// Exercise the locked SDK's own authorization URL, PKCE and JSON serializers, with no external calls.
function identityService() {
  const challenges = new Map()
  const user = {
    object: 'user',
    id: 'user_octocat',
    email: 'octo@example.test',
    email_verified: true
  }
  const provider = createAuthKit({
    clientId: 'client_test',
    apiKey: 'test-only-workos-key',
    async fetchFn(address, init) {
      const url = new URL(address)
      assert.equal(url.origin, 'https://api.workos.com')
      if (url.pathname === '/user_management/authenticate') {
        const body = JSON.parse(init.body)
        assert.equal(body.grant_type, 'authorization_code')
        assert.equal(body.client_id, 'client_test')
        assert.equal(body.client_secret, 'test-only-workos-key')
        assert.equal(challenges.get(body.code), digest(body.code_verifier))
        challenges.delete(body.code)
        return Response.json({
          user,
          authentication_method: 'GitHubOAuth',
          access_token: nonce(),
          refresh_token: nonce()
        })
      }
      if (url.pathname === `/user_management/users/${user.id}`) {
        return Response.json(user)
      }
      assert.equal(url.pathname, '/user_management/organization_memberships')
      assert.equal(url.searchParams.get('user_id'), user.id)
      return Response.json({ data: [], list_metadata: { before: null, after: null } })
    }
  })
  function callback(response) {
    assert.equal(response.status, 303)
    const target = new URL(response.headers.get('Location'))
    assert.equal(target.origin, 'https://api.workos.com')
    assert.equal(target.pathname, '/user_management/authorize')
    const query = target.searchParams
    assert.equal(query.get('provider'), 'authkit')
    assert.equal(query.get('client_id'), 'client_test')
    assert.equal(query.get('code_challenge_method'), 'S256')
    assert.equal(query.get('redirect_uri'), `${ORIGIN}/auth/callback`)
    const code = nonce()
    challenges.set(code, query.get('code_challenge'))
    const url = new URL(query.get('redirect_uri'))
    url.search = new URLSearchParams({ state: query.get('state'), code }).toString()
    const cookie = response.headers.getSetCookie()[0]
    assert.match(cookie, /^__Host-tavro-oauth-/)
    assert.match(cookie, /HttpOnly/i)
    assert.match(cookie, /Secure/i)
    assert.match(cookie, /SameSite=Lax/i)
    return { path: url.href, headers: { cookie: cookie.split(';')[0] } }
  }
  return { provider, callback, user }
}

function fixture(t, persistent = false, sharing) {
  let filename = ':memory:'
  if (persistent) {
    const dir = mkdtempSync(join(tmpdir(), 'tavro-auth-http-'))
    filename = join(dir, 'auth.sqlite')
    t.after(() => rmSync(dir, { recursive: true, force: true }))
  }
  const identity = identityService()
  const sessionKey = nonce()
  let store, app
  function start() {
    store?.close()
    store = new SessionStore({ filename, sessionKey })
    const tokens = createCloudTokens({ issuer: ORIGIN, store, env: {} })
    app = createAuthApp({
      origin: ORIGIN,
      store,
      tokens,
      provider: identity.provider,
      consoleService,
      sharing
    })
  }
  start()
  t.after(() => store.close())
  function request(path, init) {
    return app.request(new URL(path, ORIGIN).href, init)
  }
  function post(path, body, token) {
    return request(path, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(token && { authorization: `Bearer ${token}` })
      },
      body: JSON.stringify(body)
    })
  }
  return { ...identity, request, post, restart: start }
}

function binding(clientId = 'tavro-desktop') {
  const codeVerifier = nonce()
  return {
    clientId,
    codeVerifier,
    codeChallenge: digest(codeVerifier),
    codeChallengeMethod: 'S256',
    nonce: nonce(),
    state: nonce(),
    localProfileId: 'test-profile',
    scope: 'openid profile email offline_access'
  }
}

function authorize(b, redirect = REDIRECT) {
  const query = new URLSearchParams({
    client_id: b.clientId,
    code_challenge: b.codeChallenge,
    code_challenge_method: b.codeChallengeMethod,
    nonce: b.nonce,
    state: b.state,
    scope: b.scope,
    response_type: 'code',
    local_profile_id: b.localProfileId,
    redirect_uri: redirect
  })
  return `${DESKTOP}/authorize?${query.toString()}`
}

test('browser and desktop finish a PKCE login across restarts with state, origin, single-use and logout enforcement', async (t) => {
  const f = fixture(t, true)
  const b = binding()
  assert.equal((await f.request(authorize(b, `${ORIGIN}/unregistered`))).status, 400)
  assert.equal((await f.request(authorize({ ...b, clientId: 'orca-desktop' }))).status, 400)
  const upstream = f.callback(await f.request(authorize(b)))
  assert.equal((await f.request(upstream.path)).status, 400)
  const wrong = new URL(upstream.path)
  wrong.searchParams.set('state', nonce())
  assert.equal((await f.request(wrong.href, { headers: upstream.headers })).status, 400)
  f.restart()
  const callback = await f.request(upstream.path, { headers: upstream.headers })
  assert.equal(callback.status, 303)
  const target = new URL(callback.headers.get('Location'))
  assert.equal(target.origin + target.pathname, REDIRECT)
  assert.equal(target.searchParams.get('state'), b.state)
  assert.equal((await f.request(upstream.path, { headers: upstream.headers })).status, 400)
  const exchange = {
    code: target.searchParams.get('code'),
    state: b.state,
    nonce: b.nonce,
    localProfileId: b.localProfileId,
    redirectUri: REDIRECT,
    codeVerifier: b.codeVerifier
  }
  assert.equal(
    (await f.post(`${DESKTOP}/session`, { ...exchange, codeVerifier: nonce() })).status,
    401
  )
  const response = await f.post(`${DESKTOP}/session`, exchange)
  assert.equal(response.status, 200)
  const session = await response.json()
  assert.equal(session.cloud.email, 'octo@example.test')
  assert.equal((await f.post(`${DESKTOP}/session`, exchange)).status, 401)
  assert.equal(session.capabilities.flags['relay.use'], false)
  assert.equal(session.capabilities.flags['share.create'], false)
  assert.deepEqual(await (await f.request('/.well-known/jwks.json')).json(), { keys: [] })
  for (const path of ['relay-token', 'connector-token']) {
    const denied = await f.post(`${DESKTOP}/${path}`, {}, session.accessToken)
    assert.equal(denied.status, 503)
    assert.deepEqual(await denied.json(), { error: 'service_not_configured' })
  }
  assert.equal(
    (await f.post(`${DESKTOP}/org`, { orgId: 'org_foreign' }, session.accessToken)).status,
    403
  )
  f.restart()
  const refreshed = await f.post(`${DESKTOP}/refresh`, { refreshToken: session.refreshToken })
  assert.equal(refreshed.status, 200)
  const next = await refreshed.json()
  assert.notEqual(next.refreshToken, session.refreshToken)
  assert.equal(next.cloud.cloudProfileId, session.cloud.cloudProfileId)
  const ticketResponse = await f.post(
    '/v1/desktop/console/ticket',
    { page: 'home' },
    next.accessToken
  )
  assert.equal(ticketResponse.status, 200)
  const ticket = new URL((await ticketResponse.json()).url).searchParams.get('t')
  assert.equal(
    (await f.post(`${DESKTOP}/logout`, { refreshToken: next.refreshToken }, next.accessToken))
      .status,
    200
  )
  assert.equal(
    (await f.post('/v1/console/ticket/exchange', { ticket }, consoleService.secret)).status,
    401
  )
  assert.equal((await f.post(`${DESKTOP}/capabilities`, {}, next.accessToken)).status, 401)
  assert.equal(
    (await f.post(`${DESKTOP}/refresh`, { refreshToken: next.refreshToken })).status,
    401
  )
})

test('host claims require browser consent, the matching origin and host verifier; deny and cancel end the request', async (t) => {
  const f = fixture(t)
  for (const decision of ['approve', 'deny', 'cancel']) {
    const { codeVerifier, ...b } = binding('tavro-server')
    const create = await f.post(REQUESTS, {
      ...b,
      machineLabel: 'Studio computer',
      machinePlatform: 'macos'
    })
    assert.equal(create.status, 201)
    const host = await create.json()
    const claim = { requestId: host.requestId, claimToken: host.claimToken }
    const upstream = f.callback(await f.request(host.verificationUrl))
    const page = await f.request(upstream.path, { headers: upstream.headers })
    assert.equal(page.status, 200)
    const html = await page.text()
    assert.ok(
      html.includes(host.userCode) &&
        html.includes('Studio computer') &&
        html.includes(f.user.email)
    )
    assert.ok(!html.includes(host.claimToken))
    const csrf = /name="csrf" value="([A-Za-z0-9_-]+)"/.exec(html)[1]
    const cookie = page.headers
      .getSetCookie()
      .find((line) => line.startsWith('__Host-tavro-approval-'))
      .split(';')[0]
    const submit = (origin, sendCookie = true) =>
      f.request('/approve', {
        method: 'POST',
        headers: { origin, ...(sendCookie && { cookie }) },
        body: new URLSearchParams({
          csrf,
          decision: decision === 'deny' ? 'deny' : 'approve'
        })
      })
    assert.equal((await submit('https://another.example.test')).status, 403)
    assert.equal((await submit(ORIGIN, false)).status, 400)
    assert.deepEqual(await (await f.post(`${REQUESTS}/poll`, claim)).json(), { status: 'pending' })
    if (decision === 'cancel') {
      assert.equal((await f.post(`${REQUESTS}/close`, claim)).status, 200)
    }
    assert.equal((await submit(ORIGIN)).status, decision === 'cancel' ? 404 : 200)
    assert.equal((await submit(ORIGIN)).status, 400)
    const result = await (await f.post(`${REQUESTS}/poll`, claim)).json()
    if (decision !== 'approve') {
      assert.deepEqual(result, { status: decision === 'deny' ? 'denied' : 'expired' })
      continue
    }
    assert.equal(result.status, 'approved')
    const redeemed = await f.post(`${DESKTOP}/session`, { ...b, ...result, codeVerifier })
    assert.equal(redeemed.status, 200)
    assert.equal((await redeemed.json()).cloud.userId, f.user.id)
    assert.deepEqual(await (await f.post(`${REQUESTS}/poll`, claim)).json(), { status: 'expired' })
  }
})

test('provider cancellation and unverified accounts settle the originating desktop flow with no Tavro code', async (t) => {
  const f = fixture(t)
  for (const cancelled of [true, false]) {
    const b = binding()
    const upstream = f.callback(await f.request(authorize(b)))
    const url = new URL(upstream.path)
    if (cancelled) {
      url.searchParams.set('error', 'access_denied')
    } else {
      f.user.email_verified = false
    }
    const response = await f.request(url.href, { headers: upstream.headers })
    assert.equal(response.status, 303)
    const redirect = new URL(response.headers.get('Location'))
    assert.equal(redirect.origin + redirect.pathname, REDIRECT)
    assert.equal(redirect.searchParams.get('state'), b.state)
    assert.equal(redirect.searchParams.get('error'), 'access_denied')
    assert.equal(redirect.searchParams.has('code'), false)
  }
})

test('a hosted invitation or bookmarked sign-in proves identity without issuing a desktop grant', async (t) => {
  const f = fixture(t)
  const upstream = f.callback(await f.request('/sign-in'))
  const response = await f.request(upstream.path, { headers: upstream.headers })
  assert.equal(response.status, 200)
  assert.equal(response.headers.has('Location'), false)
  assert.match(await response.text(), /Account verified/)
  assert.equal((await f.request(upstream.path, { headers: upstream.headers })).status, 400)
})

test('sharing and the console prove their own service identity before receiving the signed-in profile', async (t) => {
  const sharing = { origin: 'https://share.tavro.example.test', secret: nonce() }
  const f = fixture(t, false, sharing)
  const bindingFields = binding()
  const upstream = f.callback(await f.request(authorize(bindingFields)))
  const callback = await f.request(upstream.path, { headers: upstream.headers })
  const code = new URL(callback.headers.get('Location')).searchParams.get('code')
  const exchanged = await f.post(`${DESKTOP}/session`, {
    ...bindingFields,
    code,
    redirectUri: REDIRECT
  })
  assert.equal(exchanged.status, 200)
  const session = await exchanged.json()
  const { accessToken } = session
  assert.equal(session.capabilities.flags['share.create'], true)
  const minted = await f.post('/v1/desktop/console/ticket', { page: 'home' }, accessToken)
  assert.equal(minted.status, 200)
  const ticketUrl = new URL((await minted.json()).url)
  assert.equal(ticketUrl.origin, consoleService.origin)
  const exchangeTicket = (secret) =>
    f.post('/v1/console/ticket/exchange', { ticket: ticketUrl.searchParams.get('t') }, secret)
  const inspectAccount = (secret) => f.post('/v1/sharing/introspect', { accessToken }, secret)
  assert.equal((await inspectAccount(consoleService.secret)).status, 403)
  assert.equal((await exchangeTicket(sharing.secret)).status, 403)
  for (const response of [
    await inspectAccount(sharing.secret),
    await exchangeTicket(consoleService.secret)
  ]) {
    assert.equal(response.status, 200)
    const identity = await response.json()
    assert.deepEqual(identity.cloud, session.cloud)
    assert.equal('accessToken' in identity || 'refreshToken' in identity, false)
  }
  assert.equal((await exchangeTicket(consoleService.secret)).status, 400)
  await f.post(`${DESKTOP}/logout`, { refreshToken: session.refreshToken }, accessToken)
  assert.equal((await inspectAccount(sharing.secret)).status, 401)
})
