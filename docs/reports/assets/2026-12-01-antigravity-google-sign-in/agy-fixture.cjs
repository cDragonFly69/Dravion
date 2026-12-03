// Synthetic CLI for isolated UI verification. Never contacts Google or reads the user's keychain.
const fs = require('node:fs')
const path = require('node:path')
const readline = require('node:readline')

const root = path.join(process.env.HOME, '.gemini', 'antigravity-cli')
const credentialPath = path.join(root, 'antigravity-oauth-token')
if (process.argv.includes('--version')) {
  console.log('1.99.0')
  process.exit(0)
}

const lines = readline.createInterface({ input: process.stdin })
if (process.argv.includes('--login')) {
  const login = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  login.search = new URLSearchParams({
    client_id: 'synthetic-ui-fixture',
    response_type: 'code',
    redirect_uri: 'https://antigravity.google/oauth-callback',
    state: 'synthetic-ui-state'
  }).toString()
  console.log(login.href)
  lines.once('line', (code) => {
    if (code === 'reject') {
      console.error('invalid_grant')
      process.exit(1)
    }
    if (!['first', 'second'].includes(code)) process.exit(2)
    const claims = {
      iss: 'https://accounts.google.com',
      sub: code,
      email: `${code}@example.invalid`,
      email_verified: true
    }
    const credential = {
      auth_method: 'consumer',
      id_token: `e30.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.synthetic`,
      token: {
        access_token: 'synthetic-access',
        refresh_token: `synthetic-${code}`,
        expiry: '2030-01-01T00:00:00Z'
      }
    }
    fs.mkdirSync(root, { recursive: true, mode: 0o700 })
    fs.writeFileSync(credentialPath, JSON.stringify(credential), { mode: 0o600 })
    process.exit(0)
  })
} else {
  lines.on('line', (line) => {
    const message = JSON.parse(line)
    if (message.id === undefined) return
    const result =
      message.method === 'initialize'
        ? {
            protocolVersion: 1,
            agentInfo: { name: 'Antigravity ACP Server', version: '1.99.0' },
            agentCapabilities: {
              loadSession: true,
              sessionCapabilities: { resume: {}, list: {} },
              _meta: { antigravity: { systemPrompt: { append: true } } }
            }
          }
        : { sessions: [] }
    const response =
      message.method === 'session/list' && !fs.existsSync(credentialPath)
        ? {
            jsonrpc: '2.0',
            id: message.id,
            error: { code: -32000, message: 'Authentication required' }
          }
        : { jsonrpc: '2.0', id: message.id, result }
    console.log(JSON.stringify(response))
  })
}
