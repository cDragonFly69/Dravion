// Node 24 from the repository root: node --conditions=tavro-source --import tsx <this file>
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { getRequestListener } from '@hono/node-server'
import { chromium } from 'playwright-core'
import { createAuthApp } from '../../../../cloud/apps/auth/src/app.mjs'
import { createCloudTokens } from '../../../../cloud/apps/auth/src/cloud-tokens.mjs'
import { SessionStore } from '../../../../cloud/apps/auth/src/session-store.mjs'
import { getTavroCloudAuthConfig } from '../../../../src/main/tavro-profiles/cloud-auth/profile-cloud-auth-config.ts'
import {
  exchangeTavroCloudAuthCode,
  refreshTavroCloudCapabilities,
  refreshTavroCloudSession,
  revokeTavroCloudSession,
  TavroCloudRequestError
} from '../../../../src/main/tavro-profiles/cloud-auth/profile-cloud-client.ts'
import {
  beginTavroCloudPkceFlow,
  createTavroCloudPkceSecrets
} from '../../../../src/main/tavro-profiles/cloud-auth/profile-cloud-pkce.ts'
import { sessionFromExchange } from '../../../../src/main/tavro-profiles/cloud-session/profile-cloud-session-owner.ts'
import {
  startServerSignInRequest,
  pollServerSignInRequest
} from '../../../../src/main/tavro-profiles/tavro-cloud-server-sign-in-requests.ts'

const output = import.meta.dirname
const user = {
  id: 'user_tavro_fixture',
  email: 'octo@example.test',
  emailVerified: true,
  firstName: 'Octo',
  lastName: 'Fixture'
}
const desktopViewport = { width: 1120, height: 720 }
const phoneViewport = { width: 390, height: 844 }
const machineLabel = 'Tavro test workstation'
const random = () => randomBytes(32).toString('base64url')

// Only the external identity provider is substituted. All Tavro routes and credentials use real code.
function fixtureProvider() {
  const codes = new Map()
  return {
    users: {
      async getUser(id) {
        assert.equal(id, user.id)
        return user
      },
      async listOrganizationMemberships({ userId }) {
        assert.equal(userId, user.id)
        return { autoPagination: async () => [] }
      }
    },
    async begin(redirectUri) {
      const state = random()
      const code = random()
      const codeVerifier = random()
      codes.set(code, codeVerifier)
      const callback = new URL(redirectUri)
      assert.equal(callback.hostname, '127.0.0.1')
      callback.searchParams.set('code', code)
      callback.searchParams.set('state', state)
      return { url: callback.href, state, codeVerifier }
    },
    async complete(code, verifier) {
      assert.ok(codes.has(code) && codes.get(code) === verifier, 'synthetic provider binding')
      codes.delete(code)
      return user
    }
  }
}

function configFor(origin, clientId) {
  const result = getTavroCloudAuthConfig(
    { TAVRO_CLOUD_API_URL: origin, TAVRO_CLOUD_CLIENT_ID: clientId },
    false
  )
  assert.ok(result.configured)
  return result.config
}

async function closeSession(config, session) {
  await revokeTavroCloudSession(config, session)
  for (const operation of [refreshTavroCloudCapabilities, refreshTavroCloudSession]) {
    await assert.rejects(
      () => operation(config, session),
      (error) => error instanceof TavroCloudRequestError && error.statusCode === 401
    )
  }
}

async function desktopLogin(context, config, signal) {
  const page = await context.newPage()
  const localProfileId = 'desktop-fixture'
  const returned = await beginTavroCloudPkceFlow(config, localProfileId, {
    signal,
    async openBrowser(url) {
      await page.goto(url, { waitUntil: 'commit' })
    }
  })
  let initial
  try {
    initial = await exchangeTavroCloudAuthCode(config, { ...returned, localProfileId })
    assert.ok(initial.cloud.authOrigin === config.apiBaseUrl)
    assert.equal(initial.cloud.email, user.email)
    returned.respond({ status: 'connected' })
  } catch (error) {
    returned.respond({ status: 'failed', error: 'test_exchange_failed' })
    throw error
  }
  assert.equal(new URL(page.url()).pathname, '/auth/callback')
  await page.getByRole('heading', { name: 'Signed in to Tavro' }).waitFor()
  const screenshot = await page.screenshot()
  const original = sessionFromExchange(initial)
  assert.equal(original.identity?.authOrigin, config.apiBaseUrl)
  const rotated = sessionFromExchange(await refreshTavroCloudSession(config, original))
  assert.ok(
    rotated.accessToken !== original.accessToken && rotated.refreshToken !== original.refreshToken
  )
  const capabilities = await refreshTavroCloudCapabilities(config, rotated)
  assert.equal(capabilities.cloud?.cloudProfileId, initial.cloud.cloudProfileId)
  await closeSession(config, rotated)
  return screenshot
}

async function phoneApproval(context, config, signal) {
  const { codeVerifier, codeChallenge, nonce, state } = createTavroCloudPkceSecrets()
  const localProfileId = 'host-fixture'
  const request = await startServerSignInRequest(
    config,
    {
      clientId: config.clientId,
      codeChallenge,
      codeChallengeMethod: 'S256',
      nonce,
      state,
      localProfileId,
      scope: config.scope,
      machineLabel,
      machinePlatform: 'linux'
    },
    signal
  )
  assert.equal((await pollServerSignInRequest(config, request, signal)).status, 'pending')
  const page = await context.newPage()
  const confirmation = await page.goto(request.verificationUrl)
  const policy = await confirmation.headerValue('referrer-policy')
  assert.equal(policy, 'strict-origin')
  await page.getByRole('heading', { name: 'Sign in this computer' }).waitFor()
  assert.equal(await page.locator('code').innerText(), request.userCode)
  assert.ok(await page.getByText(user.email, { exact: true }).isVisible())
  assert.ok(await page.getByText(machineLabel, { exact: true }).isVisible())
  assert.equal(await page.locator('header').innerText(), 'Tavro')
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  assert.ok(fits, 'approval page fits the phone viewport')
  const before = await page.screenshot()
  const [decision] = await Promise.all([
    page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/approve' && response.request().method() === 'POST'
    ),
    page.getByRole('button', { name: 'Approve sign-in' }).click()
  ])
  if (decision.status() !== 200) {
    const submittedOrigin = (await decision.request().allHeaders()).origin
    const originState =
      submittedOrigin === config.apiBaseUrl
        ? 'same-origin'
        : submittedOrigin === 'null'
          ? 'null'
          : submittedOrigin
            ? 'other'
            : 'missing'
    const rejection = await decision.json()
    const reason = /^[a-z_]{1,64}$/.test(rejection.error) ? rejection.error : 'unknown'
    throw new Error('Approval ' + decision.status() + ', origin ' + originState + ', ' + reason)
  }
  const headers = await decision.request().allHeaders()
  assert.equal(headers.origin, config.apiBaseUrl)
  assert.equal(headers.referer, config.apiBaseUrl + '/')
  await page.getByRole('heading', { name: 'Sign-in approved' }).waitFor()
  const after = await page.screenshot()
  const approved = await pollServerSignInRequest(config, request, signal)
  assert.equal(approved.status, 'approved')
  const exchange = await exchangeTavroCloudAuthCode(config, {
    code: approved.code,
    redirectUri: approved.redirectUri,
    codeVerifier,
    nonce,
    state,
    localProfileId
  })
  assert.equal(exchange.cloud.email, user.email)
  assert.equal(exchange.cloud.authOrigin, config.apiBaseUrl)
  assert.equal((await pollServerSignInRequest(config, request, signal)).status, 'expired')
  await closeSession(config, sessionFromExchange(exchange))
  const endpoint = new URL('/approve', config.apiBaseUrl).href
  for (const origin of ['https://unrelated.example.test', 'null']) {
    const rejection = await context.request.post(endpoint, {
      headers: { Origin: origin },
      form: {},
      maxRedirects: 0
    })
    assert.equal(rejection.status(), 403)
    assert.deepEqual(await rejection.json(), { error: 'invalid_origin' })
  }
  return { before, after, policy }
}

const store = new SessionStore({ filename: ':memory:', sessionKey: randomBytes(32) })
const server = createServer()
const stop = new AbortController()
const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(30_000)])
let browser
let stage = 'loopback server'
try {
  const listening = once(server, 'listening')
  server.listen(0, '127.0.0.1')
  await listening
  const origin = 'http://127.0.0.1:' + server.address().port
  const tokens = createCloudTokens({ issuer: origin, store, env: {} })
  const app = createAuthApp({ origin, tokens, store, provider: fixtureProvider() })
  server.on('request', getRequestListener(app.fetch))
  stage = 'isolated browser'
  browser = await chromium.launch({ channel: 'chrome', headless: true, timeout: 15000 })
  const desktop = await browser.newContext({ viewport: desktopViewport, colorScheme: 'light' })
  const phone = await browser.newContext({
    viewport: phoneViewport,
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    colorScheme: 'light'
  })
  let externalRequests = 0
  for (const context of [desktop, phone]) {
    context.setDefaultTimeout(8000)
    await context.route('**/*', (route) => {
      if (new URL(route.request().url()).hostname === '127.0.0.1') return route.continue()
      externalRequests++
      return route.abort()
    })
  }
  stage = 'desktop PKCE, callback and session lifecycle'
  const desktopScreenshot = await desktopLogin(desktop, configFor(origin, 'tavro-desktop'), signal)
  stage = 'phone approval and host exchange'
  const screenshots = await phoneApproval(phone, configFor(origin, 'tavro-server'), signal)
  assert.equal(externalRequests, 0)
  stage = 'evidence'
  const receipt = {
    recordedAt: new Date().toISOString(),
    node: process.version,
    chromium: browser.version(),
    identityProvider: 'local test adapter with a synthetic verified identity',
    network: 'loopback HTTP between the real Tavro client, Hono and an isolated Chrome',
    browserExternalRequests: externalRequests,
    desktop: {
      viewport: desktopViewport,
      pkce: 'S256',
      callback: 'Signed in to Tavro',
      issuerBound: true,
      refreshRotatedBothTokens: true,
      capabilitiesMatchedProfile: true,
      accessAfterLogout: 401,
      refreshAfterLogout: 401
    },
    phone: {
      viewport: phoneViewport,
      machineLabel,
      syntheticAccount: user.email,
      codeMatchedHost: true,
      fitViewport: true,
      confirmationReferrerPolicy: screenshots.policy,
      sameOriginHeader: true,
      referrerContainedOnlyOrigin: true,
      approvalPost: 200,
      emptyRequestsWithForeignAndNullOrigin: 403,
      hostPoll: 'approved',
      hostExchangeAccountMatched: true,
      secondHostPoll: 'expired',
      accessAfterLogout: 401,
      refreshAfterLogout: 401
    },
    deployment:
      'Live GitHub, WorkOS, packaged Electron, native mobile and public TLS were outside this run.'
  }
  await Promise.all([
    writeFile(join(output, 'desktop-return.png'), desktopScreenshot),
    writeFile(join(output, 'phone-confirm.png'), screenshots.before),
    writeFile(join(output, 'phone-approved.png'), screenshots.after),
    writeFile(join(output, 'browser-interop.json'), JSON.stringify(receipt, null, 2) + '\n')
  ])
  console.info('Passed desktop lifecycle, mobile approval and host exchange.')
} catch (error) {
  // Browser errors can include callback URLs and assertion details can include one-use secrets.
  const location = String(error.stack).match(/browser-interop\.mjs:\d+:\d+/)?.[0] ?? ''
  const detail = error.message.startsWith('Approval ') ? error.message : ''
  console.error(
    'Failed at',
    stage,
    location,
    error.name,
    error.code ?? error.errorCode ?? '',
    detail
  )
  process.exitCode = 1
} finally {
  stop.abort()
  try {
    await browser?.close()
  } finally {
    if (server.listening) {
      const closed = once(server, 'close')
      server.close()
      server.closeAllConnections()
      await closed
    }
    store.close()
  }
}
