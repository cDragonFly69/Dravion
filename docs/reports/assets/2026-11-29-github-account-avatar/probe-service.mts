import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { _electron, type ElectronApplication } from '@stablyai/playwright-test'
import {
  createElectronHomeIsolation,
  assertElectronResolvedIsolatedHome
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes'

// Read only the active account, under the installed app's existing keychain identity.
// Never rotate credentials, save the response, or inspect unrelated accounts.
const temporary = mkdtempSync('/private/tmp/dravion-code-theme-avatar-probe-')
const profile = path.join(temporary, 'profile')
const evidence = import.meta.dirname
const isolation = createElectronHomeIsolation({
  inheritedEnv: process.env,
  launchEnv: {},
  extraEnv: {},
  userDataDir: profile
})
const tracker = createOwnedProcessTracker(temporary)
const dataRoot = path.join(os.homedir(), 'Library/Application Support/orca')
const result: Record<string, unknown> = {
  readOnly: true,
  tokenRotation: false,
  realAccountDataCopied: false,
  stage: 'launch'
}
const unhandled: string[] = []
const onUnhandled = (error: unknown) =>
  unhandled.push(error instanceof Error ? error.message : 'Unhandled launch failure')
process.on('unhandledRejection', onUnhandled)
let app: ElectronApplication | undefined
const keepAlive = setInterval(() => {}, 1000)
async function bounded<T>(operation: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Read-only account probe timed out')), timeoutMs)
      })
    ])
  } finally {
    clearTimeout(timer)
  }
}
try {
  app = await _electron.launch({
    executablePath: '/Applications/Tavro.app/Contents/MacOS/Tavro',
    args: [`--user-data-dir=${profile}`, '-ApplePersistenceIgnoreState', 'YES'],
    env: { ...isolation.env, ORCA_BACKGROUND_LAUNCH: '1', ORCA_E2E_HEADLESS: '1' },
    timeout: 25_000
  })
  app.process().stdout?.on('data', (chunk: Buffer) => {
    const stage = chunk.toString().match(/AVATAR_PROBE_STAGE:(decrypt|request|response)\b/)
    if (stage) result.stage = stage[1]
  })
  tracker.observe()
  result.stage = 'app-ready'
  await bounded(
    app.evaluate(async ({ app }) => {
      await app.whenReady()
      return true
    }),
    10_000
  )
  assertElectronResolvedIsolatedHome(
    await app.evaluate(({ app }) => app.getPath('home')),
    isolation
  )
  assert.equal(
    await app.evaluate(
      ({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().filter((window) => window.isVisible()).length
    ),
    0
  )
  await app.evaluate('globalThis.__name = (value) => value')
  const index = JSON.parse(readFileSync(path.join(dataRoot, 'orca-profile-index.json'), 'utf8'))
  const active = index.profiles.find((entry: { id: string }) => entry.id === index.activeProfileId)
  if (!active?.cloud) throw new Error('No connected account')
  const sealed = JSON.parse(
    readFileSync(path.join(dataRoot, 'profiles', active.id, 'account-session.json.enc'), 'utf8')
  )
  Object.assign(
    result,
    await bounded(
      app.evaluate(
        async ({ safeStorage, net }, { sealed, cloud }) => {
          if (sealed.format !== 'electron-safe-storage-v1')
            throw new Error('Unexpected session format')
          process.stdout.write('AVATAR_PROBE_STAGE:decrypt\n')
          const session = JSON.parse(
            safeStorage.decryptString(Buffer.from(sealed.ciphertext, 'base64'))
          )
          if (
            session.identity &&
            (session.identity.userId !== cloud.userId ||
              session.identity.cloudProfileId !== cloud.cloudProfileId)
          )
            throw new Error('Account identity mismatch')
          process.stdout.write('AVATAR_PROBE_STAGE:request\n')
          const response = await net.fetch(
            'https://login.onorca.dev/v1/desktop/auth/capabilities',
            {
              method: 'POST',
              headers: {
                'content-type': 'application/json',
                authorization: `Bearer ${session.accessToken}`
              },
              body: '{}',
              redirect: 'error',
              signal: AbortSignal.timeout(15_000)
            }
          )
          process.stdout.write('AVATAR_PROBE_STAGE:response\n')
          const details: Record<string, unknown> = {
            persistedCloudFields: Object.keys(cloud),
            expired: session.expiresAt <= Date.now(),
            httpStatus: response.status
          }
          if (response.ok) {
            const body = await response.json()
            details.responseFields = Object.keys(body)
            details.cloudFields = Object.keys(body.cloud ?? {})
            details.avatarPresent =
              typeof body.cloud?.avatarUrl === 'string' && body.cloud.avatarUrl.length > 0
            details.imageFields = Object.keys(body.cloud ?? {}).filter((key) =>
              /avatar|image|picture|github/i.test(key)
            )
            details.identityMatches =
              !body.cloud ||
              (body.cloud.userId === cloud.userId &&
                body.cloud.cloudProfileId === cloud.cloudProfileId)
          }
          return details
        },
        { sealed, cloud: active.cloud }
      ),
      20_000
    )
  )
  result.stage = 'complete'
} catch (error) {
  result.error = error instanceof Error ? error.message : 'Probe failed'
} finally {
  // A synchronous keychain prompt can block Electron's event loop; terminate only this disposable instance.
  const cleanup = await tracker.cleanup(profile)
  result.remainingProcesses = cleanup.remaining.length
  rmSync(temporary, { recursive: true, force: true })
  result.temporaryRemoved = !existsSync(temporary)
  result.unhandled = unhandled
  clearInterval(keepAlive)
  process.off('unhandledRejection', onUnhandled)
  mkdirSync(evidence, { recursive: true })
  writeFileSync(path.join(evidence, 'service-probe.json'), JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify(result))
  process.exitCode = result.error ? 1 : 0
}
