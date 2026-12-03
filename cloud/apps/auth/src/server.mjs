import { serve } from '@hono/node-server'
import { deployment } from './deployment.mjs'
import { createAuthKit } from './authkit.mjs'
import { createAuthApp } from './app.mjs'
import { createCloudTokens } from './cloud-tokens.mjs'
import { SessionStore } from './session-store.mjs'

const config = deployment(process.env)
const store = new SessionStore(config)
const provider = createAuthKit(config.workos)
const tokens = createCloudTokens({ issuer: config.origin, store })
const app = createAuthApp({ ...config, store, provider, tokens })
const server = serve({ fetch: app.fetch, port: config.port, hostname: config.hostname })
server.requestTimeout = 30_000
server.headersTimeout = 10_000
server.once('listening', () => console.info('[tavro-auth] listening on port', config.port))
function stop() {
  server.close(() => store.close())
}
process.once('SIGTERM', stop)
process.once('SIGINT', stop)
