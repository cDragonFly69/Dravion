function required(env, name) {
  const value = env[name]?.trim()
  if (!value) {
    throw new Error(`Set ${name} before starting Tavro auth`)
  }
  return value
}

function trustedOrigin(raw, dev) {
  const url = new URL(raw)
  const local = ['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname)
  if (
    url.origin !== raw.replace(/\/$/, '') ||
    (url.protocol !== 'https:' && !(dev && local && url.protocol === 'http:')) ||
    /(?:^|\.)(?:onorca|orca)\.dev\.?$/i.test(url.hostname)
  ) {
    throw new Error('Set a Tavro-owned HTTPS origin')
  }
  return url.origin
}

function integration(env, kind, dev) {
  const url = env[`AUTH_${kind}_ORIGIN`]?.trim()
  const secret = env[`AUTH_${kind}_SECRET`]
  if (!url && !secret) {
    return undefined
  }
  if (!url || !secret || Buffer.byteLength(secret) < 32) {
    throw new Error(
      `Set both AUTH_${kind}_ORIGIN and a distinct AUTH_${kind}_SECRET of at least 32 bytes`
    )
  }
  return { origin: trustedOrigin(url, dev), secret }
}

export function deployment(env) {
  const dev = env.NODE_ENV === 'development' || env.NODE_ENV === 'test'
  const port = Number(env.PORT ?? 8080)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Invalid PORT')
  }
  const origin = trustedOrigin(required(env, 'AUTH_ORIGIN'), dev)
  const filename = required(env, 'AUTH_DATABASE_PATH')
  if (!dev && filename === ':memory:') {
    throw new Error('Set a persistent AUTH_DATABASE_PATH')
  }
  const workos = {
    apiKey: required(env, 'WORKOS_API_KEY'),
    clientId: required(env, 'WORKOS_CLIENT_ID')
  }
  const sessionKey = required(env, 'AUTH_SESSION_KEY')
  const consoleService = integration(env, 'CONSOLE', dev)
  const sharing = integration(env, 'SHARING', dev)
  const secrets = [sessionKey, workos.apiKey, consoleService?.secret, sharing?.secret].filter(
    Boolean
  )
  if (new Set(secrets).size !== secrets.length || consoleService?.origin === origin) {
    throw new Error('Use separate integration credentials and a distinct console service origin')
  }
  return {
    origin,
    port,
    workos,
    consoleService,
    sharing,
    sessionKey,
    filename,
    hostname: env.AUTH_BIND_HOST || '127.0.0.1'
  }
}
