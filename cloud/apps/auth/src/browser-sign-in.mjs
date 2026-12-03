import { randomBytes } from 'node:crypto'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { html } from 'hono/html'
import deployment from '../../../../src/shared/product/tavro-cloud.json' with { type: 'json' }
import { AuthStoreError } from './session-store.mjs'
import { syncAccount } from './authkit.mjs'
import { approvalPage, page } from './approval-page.mjs'

export const DESKTOP_CLIENT = deployment.desktopClientId
export const SERVER_CLIENT = deployment.serverClientId
export const HOST_CODE = '/v1/desktop/auth/server-sign-in/code'
export const CALLBACK = '/auth/callback'
const CHALLENGE = /^[a-zA-Z0-9_-]{43}$/
const RANDOM_PARAMETER = /^[A-Za-z0-9._~-]{22,128}$/
const CLIENT_SCOPES = new Set(['openid', 'profile', 'email', 'offline_access'])
const COOKIE_SECONDS = 600

export function requireInput(condition, code = 'invalid_request') {
  if (!condition) {
    throw new AuthStoreError(400, code)
  }
}

export function validateBinding(input, clientId) {
  if (input.clientId !== clientId) {
    throw new AuthStoreError(400, 'unauthorized_client')
  }
  requireInput(input.codeChallengeMethod === 'S256' && CHALLENGE.test(input.codeChallenge ?? ''))
  requireInput(typeof input.state === 'string' && RANDOM_PARAMETER.test(input.state))
  requireInput(typeof input.nonce === 'string' && RANDOM_PARAMETER.test(input.nonce))
  requireInput(
    typeof input.localProfileId === 'string' &&
      input.localProfileId.length > 0 &&
      input.localProfileId.length <= 256 &&
      !/\p{Cc}/u.test(input.localProfileId)
  )
  const scopes = typeof input.scope === 'string' ? input.scope.split(' ') : []
  requireInput(
    scopes.includes('openid') && scopes.every((scope) => CLIENT_SCOPES.has(scope)),
    'invalid_scope'
  )
}

function authorizeRequest(search, origin) {
  const input = {
    clientId: search.get('client_id'),
    scope: search.get('scope'),
    redirectUri: search.get('redirect_uri'),
    codeChallenge: search.get('code_challenge'),
    codeChallengeMethod: search.get('code_challenge_method'),
    state: search.get('state'),
    nonce: search.get('nonce'),
    localProfileId: search.get('local_profile_id')
  }
  const remote = input.clientId === SERVER_CLIENT
  validateBinding(input, remote ? SERVER_CLIENT : DESKTOP_CLIENT)
  requireInput(search.get('response_type') === 'code', 'unsupported_response_type')
  const redirect = input.redirectUri
  // Exact spelling excludes aliases, credentials, path normalization, queries and fragments.
  const loopback = /^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})\/auth\/callback$/.exec(redirect ?? '')
  requireInput(
    (loopback && Number(loopback[1]) <= 65535) || (remote && redirect === origin + HOST_CODE),
    'invalid_redirect_uri'
  )
  return input
}

function callbackToDesktop(context, binding, code, error) {
  const target = new URL(binding.redirectUri)
  target.searchParams.set('state', binding.state)
  if (error) {
    target.searchParams.set('error', error)
  } else {
    target.searchParams.set('code', code)
  }
  return context.redirect(target.href, 303)
}

export function routeBrowserSignIn(app, { origin, store, provider, now }) {
  const secure = origin.startsWith('https:')
  const cookieOptions = {
    secure,
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: COOKIE_SECONDS
  }
  const cookieName = (kind, key) => `${secure ? '__Host-' : ''}tavro-${kind}-${key}`

  async function start(context, flow) {
    const { url, state, codeVerifier } = await provider.begin(origin + CALLBACK)
    const ticket = store.putBrowserGrant('authkit', { flow, state })
    setCookie(context, cookieName('oauth', state), `${ticket}.${codeVerifier}`, cookieOptions)
    return context.redirect(url, 303)
  }

  // AuthKit sends bookmarked sign-ins and emailed invitations here without a desktop request.
  app.get('/sign-in', (context) => start(context, { type: 'web' }))
  app.get('/v1/desktop/auth/authorize', (context) => {
    const binding = authorizeRequest(new URL(context.req.url).searchParams, origin)
    return start(context, { type: 'desktop', binding })
  })
  app.get('/approve', (context) => {
    const request = store.getServerRequest(context.req.query('user_code'))
    return start(context, {
      type: 'approve',
      requestId: request.requestId,
      userCode: request.userCode
    })
  })
  app.get(CALLBACK, async (context) => {
    const state = context.req.query('state')
    requireInput(typeof state === 'string' && RANDOM_PARAMETER.test(state), 'invalid_state')
    const name = cookieName('oauth', state)
    const parts = getCookie(context, name)?.split('.')
    requireInput(parts?.length === 2, 'invalid_state')
    const [ticket, verifier] = parts
    const grant = store.takeBrowserGrant('authkit', ticket)
    deleteCookie(context, name, { path: '/', secure })
    requireInput(grant.state === state, 'invalid_state')
    const { flow } = grant
    if (context.req.query('error')) {
      const error =
        context.req.query('error') === 'access_denied' ? 'access_denied' : 'authorization_failed'
      return flow.type === 'desktop'
        ? callbackToDesktop(context, flow.binding, null, error)
        : context.html(page('Sign-in cancelled', html`<p>Return to Tavro to start again.</p>`))
    }
    const code = context.req.query('code')
    requireInput(code && code.length <= 4096)
    let user
    let authenticatedAt
    try {
      user = await provider.complete(code, verifier)
      authenticatedAt = now()
      await syncAccount(store, provider.users, user.id, user)
    } catch (error) {
      // A verified desktop callback must settle the waiting client even if the provider fails.
      if (flow.type !== 'desktop') {
        throw error
      }
      const reason =
        error instanceof AuthStoreError && error.status === 403
          ? 'access_denied'
          : 'authorization_failed'
      return callbackToDesktop(context, flow.binding, null, reason)
    }
    if (flow.type === 'desktop') {
      const code = store.issueCode(user.id, flow.binding, authenticatedAt)
      return callbackToDesktop(context, flow.binding, code)
    }
    if (flow.type === 'web') {
      return context.html(
        page(
          'Account verified',
          html`<p>Open Tavro and sign in to use this account on your computer.</p>`
        )
      )
    }
    const request = store.getServerRequest(flow.userCode)
    requireInput(request.requestId === flow.requestId)
    const csrf = randomBytes(32).toString('base64url')
    const approval = store.putBrowserGrant('approval', {
      csrf,
      requestId: request.requestId,
      userCode: request.userCode,
      userId: user.id,
      authenticatedAt
    })
    setCookie(context, cookieName('approval', csrf), approval, cookieOptions)
    // The consent POST needs its Origin; the provider's callback query must stay private.
    context.header('Referrer-Policy', 'strict-origin')
    return context.html(approvalPage(request, user, csrf))
  })
  app.post('/approve', async (context) => {
    if (context.req.header('Origin') !== origin) {
      throw new AuthStoreError(403, 'invalid_origin')
    }
    requireInput(
      context.req.header('Content-Type')?.split(';')[0] === 'application/x-www-form-urlencoded'
    )
    const form = await context.req.parseBody()
    requireInput(typeof form.csrf === 'string' && CHALLENGE.test(form.csrf))
    requireInput(form.decision === 'approve' || form.decision === 'deny')
    const name = cookieName('approval', form.csrf)
    const ticket = getCookie(context, name)
    requireInput(ticket, 'invalid_browser_grant')
    const grant = store.takeBrowserGrant('approval', ticket)
    requireInput(grant.csrf === form.csrf, 'invalid_browser_grant')
    const approved = form.decision === 'approve'
    if (approved) {
      await syncAccount(store, provider.users, grant.userId)
    }
    store.decideServerRequest({ ...grant, approved }, grant.authenticatedAt)
    deleteCookie(context, name, { path: '/', secure })
    return context.html(
      page(
        approved ? 'Sign-in approved' : 'Sign-in denied',
        html`<p>You can return to the computer that requested sign-in.</p>`
      )
    )
  })
  app.get(HOST_CODE, (context) => {
    const code = context.req.query('code')
    const state = context.req.query('state')
    if (context.req.query('error')) {
      return context.html(page('Sign-in cancelled', html`<p>Return to Tavro to start again.</p>`))
    }
    requireInput(CHALLENGE.test(code ?? '') && RANDOM_PARAMETER.test(state ?? ''))
    return context.html(
      page(
        'Return to Tavro',
        html`<p>Copy this code to the Tavro host that requested it.</p>
          <code>${code}</code>`
      )
    )
  })
}
