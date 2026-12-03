import assert from 'node:assert/strict'
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto'
import { test } from 'node:test'
import { createLocalJWKSet, jwtVerify } from 'jose'
import { createCloudTokens } from '../src/cloud-tokens.mjs'
import { AUTH, ORG, USER, VERIFIER, exchange, open } from './session-fixture.mjs'

const ISSUER = 'https://tavro.example.test'
const MACHINE = 'machine-test-id-111'
const MINUTE = 60_000

function config(extra = {}) {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  return { AUTH_SIGNING_PRIVATE_KEY: privateKey.export({ format: 'pem', type: 'pkcs8' }), ...extra }
}

function connectorBody(key, signedAt, { reset, userId = USER.id } = {}) {
  const publicKey = key.publicKey.export({ format: 'jwk' }).x
  const nonce = randomBytes(16).toString('base64url')
  const message = [
    'tavro-connector-host-proof/v1',
    userId,
    MACHINE,
    publicKey,
    String(signedAt),
    nonce,
    reset ? 'reset' : 'mint'
  ].join('\n')
  const signature = sign(null, Buffer.from(message), key.privateKey).toString('base64url')
  return {
    machineId: MACHINE,
    hostKey: { publicKey, signedAt, nonce, signature, ...(reset && { reset: true }) }
  }
}

test('cloud token signing stays disabled until the service and a valid signing key are configured', async (t) => {
  const { store } = open(t)
  const unconfigured = createCloudTokens({ issuer: ISSUER, store, env: {} })
  assert.deepEqual(unconfigured.jwks(), { keys: [] })
  assert.deepEqual(unconfigured.flags, { 'relay.use': false, 'connector.hostKey': false })
  await assert.rejects(unconfigured.mintRelay('no-token', {}), { status: 503 })
  await assert.rejects(unconfigured.mintConnector('no-token', {}), { status: 503 })
  assert.throws(
    () => createCloudTokens({ issuer: ISSUER, store, env: { AUTH_RELAY_ENABLED: 'true' } }),
    /AUTH_SIGNING_PRIVATE_KEY/
  )
  assert.throws(
    () => createCloudTokens({ issuer: ISSUER, store, env: { AUTH_WAKE_ENABLED: 'true' } }),
    /AUTH_CONNECTOR|connector/
  )
  assert.throws(
    () => createCloudTokens({ issuer: ISSUER, store, env: { AUTH_RELAY_ENABLED: 'yes' } }),
    /true or false/
  )
  assert.throws(
    () => createCloudTokens({ issuer: 'http://remote.test', store, env: config() }),
    /HTTPS/
  )
  const wrongKey = generateKeyPairSync('ed25519').privateKey.export({
    type: 'pkcs8',
    format: 'pem'
  })
  assert.throws(
    () => createCloudTokens({ issuer: ISSUER, store, env: { AUTH_SIGNING_PRIVATE_KEY: wrongKey } }),
    /P-256/
  )
})

test('relay tokens bind the public host key fingerprint, profile, organization and dedicated audience', async (t) => {
  const { store, now } = open(t)
  store.syncIdentity(USER, [ORG])
  const session = exchange(store)
  store.selectOrg(session.accessToken, ORG.orgId)
  const tokens = createCloudTokens({
    issuer: ISSUER,
    store,
    now,
    env: config({ AUTH_RELAY_ENABLED: 'true' })
  })
  const x = generateKeyPairSync('x25519').publicKey.export({ format: 'jwk' }).x
  const rawKey = Buffer.from(x, 'base64url')
  const relayHostId = createHash('sha256').update(rawKey).digest('base64url').slice(0, 16)
  const body = { relayHostId, hostPublicKeyB64: rawKey.toString('base64') }
  assert.equal(tokens.jwks().keys.length, 1)
  assert.equal(tokens.jwks().keys[0].d, undefined)
  await assert.rejects(tokens.mintRelay('other-token', body), { status: 401 })
  await assert.rejects(
    tokens.mintRelay(session.accessToken, { ...body, relayHostId: '0000000000000000' }),
    { status: 403 }
  )
  await assert.rejects(tokens.mintRelay(session.accessToken, { ...body, hostPublicKeyB64: x }), {
    status: 403
  })
  const { relayToken, expiresAt } = await tokens.mintRelay(session.accessToken, body)
  const keys = createLocalJWKSet(tokens.jwks())
  const options = {
    issuer: ISSUER,
    audience: 'tavro-relay',
    algorithms: ['ES256'],
    currentDate: new Date(now())
  }
  const { payload, protectedHeader } = await jwtVerify(relayToken, keys, options)
  assert.equal(protectedHeader.kid, tokens.jwks().keys[0].kid)
  assert.equal(payload.purpose, 'host-control')
  assert.equal(payload.relayHostId, relayHostId)
  assert.equal(payload.sub, USER.id)
  assert.equal(payload.prof, session.cloud.cloudProfileId)
  assert.equal(payload.org, ORG.orgId)
  assert.equal(expiresAt, payload.exp * 1000)
  await assert.rejects(
    jwtVerify(relayToken, keys, { ...options, audience: 'tavro-connector-wake' }),
    { code: 'ERR_JWT_CLAIM_VALIDATION_FAILED' }
  )
  await assert.rejects(
    jwtVerify(relayToken, keys, { ...options, currentDate: new Date(expiresAt) }),
    { code: 'ERR_JWT_EXPIRED' }
  )
})

test('Ed25519 proof covers the signed fields and account; expired or replayed proofs cannot mint', async (t) => {
  const { store, now } = open(t)
  store.syncIdentity(USER, [])
  const session = exchange(store)
  const tokens = createCloudTokens({
    issuer: ISSUER,
    store,
    now,
    env: config({ AUTH_CONNECTOR_ENABLED: 'true', AUTH_WAKE_ENABLED: 'true' })
  })
  const key = generateKeyPairSync('ed25519')
  const mint = (body) => tokens.mintConnector(session.accessToken, body)
  const body = connectorBody(key, now())
  await assert.rejects(mint({ machineId: MACHINE }), { code: 'host_proof_required' })
  await assert.rejects(mint({ ...body, machineId: 'different-machine-id' }), {
    code: 'host_proof_invalid'
  })
  await assert.rejects(mint({ ...body, hostKey: { ...body.hostKey, reset: true } }), {
    code: 'host_proof_invalid'
  })
  await assert.rejects(mint(connectorBody(key, now(), { userId: 'another-account' })), {
    code: 'host_proof_invalid'
  })
  await assert.rejects(mint(connectorBody(key, now() - 6 * MINUTE)), {
    status: 403,
    code: 'host_proof_stale',
    serverTime: now()
  })
  const result = await mint(body)
  await assert.rejects(mint(body), { code: 'host_proof_replayed' })
  const verify = (value, audience) =>
    jwtVerify(value, createLocalJWKSet(tokens.jwks()), {
      audience,
      issuer: ISSUER,
      algorithms: ['ES256'],
      currentDate: new Date(now())
    })
  const connector = (await verify(result.connectorToken, 'tavro-connector')).payload
  assert.equal(connector.purpose, 'connector-host')
  assert.equal(connector.mid, MACHINE)
  assert.equal(connector.sub, USER.id)
  const wake = (await verify(result.wakeToken.token, 'tavro-connector-wake')).payload
  assert.equal(wake.purpose, 'connector-wake')
  assert.equal(wake.sub, USER.id)
  assert.equal(wake.mid, MACHINE)
  assert.equal(result.wakeToken.expiresAt, wake.exp * 1000)
  await assert.rejects(verify(result.connectorToken, 'tavro-connector-wake'), {
    code: 'ERR_JWT_CLAIM_VALIDATION_FAILED'
  })
  await assert.rejects(verify(result.wakeToken.token, 'tavro-connector'), {
    code: 'ERR_JWT_CLAIM_VALIDATION_FAILED'
  })
})

test('replacing a registered host key requires recent upstream sign-in regardless of exchange, refresh, or additional profiles', async (t) => {
  const { store, now, advance } = open(t)
  store.syncIdentity(USER, [])
  const tokens = createCloudTokens({
    issuer: ISSUER,
    store,
    now,
    env: config({ AUTH_CONNECTOR_ENABLED: 'true' })
  })
  const session = exchange(store)
  const firstKey = generateKeyPairSync('ed25519'),
    replacement = generateKeyPairSync('ed25519')
  const mint = (s, key, reset) =>
    tokens.mintConnector(s.accessToken, connectorBody(key, now(), { reset }))
  const result = await mint(session, firstKey)
  assert.equal(result.wakeToken, undefined)
  await assert.rejects(mint(session, replacement), { code: 'host_key_mismatch' })
  const code = store.issueCode(USER.id, AUTH)
  advance(4 * MINUTE)
  const delayed = store.exchangeCode({ ...AUTH, code, codeVerifier: VERIFIER })
  advance(2 * MINUTE)
  const refreshed = store.refresh(session.refreshToken)
  const derived = store.createProfile(refreshed.accessToken, refreshed.refreshToken)
  for (const credential of [delayed, refreshed, derived]) {
    await assert.rejects(mint(credential, replacement, true), { code: 'recent_sign_in_required' })
  }
  const reauthenticated = exchange(store)
  await mint(reauthenticated, replacement, true)
  await assert.rejects(mint(reauthenticated, firstKey), { code: 'host_key_mismatch' })
})
