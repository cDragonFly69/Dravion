import assert from 'node:assert/strict'
import { accessSync, constants, readFileSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { runProcess } from '@tavro/process-host'
import { setAppEnvironment } from '../../../../src/shared/app-lifecycle/app-environment'
import type { GlobalSettings } from '../../../../src/shared/settings/global-settings-types'

const executable = resolve(process.argv[2])
accessSync(executable, constants.X_OK)
const userData = join(homedir(), 'Library/Application Support/Tavro')
setAppEnvironment({
  getPath: (key) => key === 'userData' ? userData : key === 'home' ? homedir() : tmpdir(),
  getAppPath: () => process.cwd(),
  getVersion: () => 'login-route-verification',
  isPackaged: () => false,
  onWillQuit: () => {},
  exit: () => { throw new Error('Unexpected app exit') },
  getAppMetrics: () => []
})
const { activeProfileId } = JSON.parse(readFileSync(join(userData, 'tavro-profile-index.json'), 'utf8'))
assert.match(activeProfileId, /^[\w-]+$/)
const profile = join(userData, 'profiles', activeProfileId)
const db = new DatabaseSync(join(profile, 'profile-state.db'), { readOnly: true })
let settings: GlobalSettings
try {
  const row = db.prepare('SELECT payload FROM profile_state_documents WHERE domain = ?').get('settings')
  if (typeof row?.payload !== 'string') throw new Error('The active settings document is missing.')
  settings = JSON.parse(row.payload)
} finally {
  db.close()
}

const { createAgySignInHost } = await import('../../../../src/main/runtime/rpc/methods/accounts/antigravity-chat-sign-in-host')
const { acpHostBackendInput } = await import('../../../../src/main/acp/launch/acp-launch-command')
const { ANTIGRAVITY_LAUNCH_SPEC } = await import('../../../../src/main/antigravity/antigravity-acp-launch-spec')
const { rememberManagedAgentRelease } = await import('../../../../src/main/managed-agent-cli/managed-agent-cli-registry')
const { fetchAntigravityRateLimits } = await import('../../../../src/main/rate-limits/providers/antigravity/antigravity-usage-fetcher')
const { agyCredentialPresence } = await import('../../../../src/main/antigravity/agy-credential-presence')
rememberManagedAgentRelease('antigravity', dirname(executable))
const signal = AbortSignal.timeout(48_000)
const context = { runtime: { requireStore: () => ({ getSettings: () => settings }) } }
const host = createAgySignInHost(context as Parameters<typeof createAgySignInHost>[0], () => {})
const launch = await host.agy(signal)
assert.equal(launch.command, executable)
const bypassOnly = await acpHostBackendInput(ANTIGRAVITY_LAUNCH_SPEC,
  { HOME: homedir(), PATH: '/usr/bin:/bin', NO_PROXY: 'localhost' }, profile, settings)
assert.ok(bypassOnly?.env.HTTPS_PROXY && bypassOnly.env.no_proxy === 'localhost')
const version = await runProcess({ program: launch.command, args: ['--version'], env: launch.env, timeoutMs: 5000 })
assert.equal(version.code, 0)
const versionNumber = version.stdout.match(/\d+\.\d+\.\d+/)?.[0]
assert.ok(versionNumber)
const result = await runProcess({
  program: '/usr/bin/curl',
  args: ['--disable', '--silent', '--output', '/dev/null', '--write-out', '%{http_connect} %{http_code}',
    '--max-time', '10', 'https://oauth2.googleapis.com/token'],
  env: launch.env, timeoutMs: 12_000
})
assert.equal(result.code, 0)
assert.match(result.stdout.trim(), /^200 [234]\d\d$/)
const credentialPresence = await agyCredentialPresence(launch.env.HOME ?? homedir())
assert.equal(credentialPresence, 'present', 'The official runtime needs a readable account.')
const reading = await fetchAntigravityRateLimits({
  launch: { ...launch, authConfigured: credentialPresence === 'present' }, signal, resolveCwd: tmpdir
})
const [proxyConnectHttpStatus, anonymousTokenGetHttpStatus] = result.stdout.trim().split(' ').map(Number)
const receipt = {
  observedAt: new Date().toISOString(),
  cliVersion: versionNumber,
  officialSignInHost: true,
  bypassOnlyUsesProxy: true,
  proxyConnectHttpStatus,
  anonymousTokenGetHttpStatus,
  credentialPresence,
  officialUsage: reading.status,
  failureKind: reading.usageMetadata?.failureKind ?? null,
  modelRequests: 0
}
writeFileSync(new URL('./verification/live-login-route.json', import.meta.url), JSON.stringify(receipt, null, 2) + '\n')
console.log(JSON.stringify(receipt))
if (reading.status !== 'ok') process.exitCode = 2
