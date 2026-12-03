import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import {
  prepareEnv,
  seedLegacy,
  model,
  accounts,
  type Meta,
  type PickerTab
} from './subscription-profile.mts'
import { subscriptionControls, digest, compiledFiles } from './subscription-controls.mts'
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import {
  getElectronIsolatedKeychainArgs,
  getTavroElectronLaunchArgs
} from '../../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args.ts'
import { closeElectronAppForE2E } from '../../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown.ts'
import type { CcSwitchSelection } from '../../../../../src/shared/cc-switch/cc-switch-types.ts'

const [stage, bundle, suppliedDir, expectedAsar] = process.argv.slice(2)
assert.ok(['prepare', 'seed', 'after', 'reopen'].includes(stage))
const compiled = bundle === 'out'
const candidate = realpathSync(compiled ? process.cwd() : bundle)
if (!compiled) {
  assert.equal(path.basename(candidate), 'Tavro.app')
  assert.ok(candidate.startsWith('/private/tmp/') || candidate === '/Applications/Tavro.app')
}
const output = path.join(import.meta.dirname, compiled ? 'compiled' : '', stage)
mkdirSync(output, { recursive: true })
const dir =
  stage === 'prepare'
    ? mkdtempSync('/private/tmp/dravion-code-theme-subscription-')
    : realpathSync(suppliedDir)
assert.ok(dir.startsWith('/private/tmp/dravion-code-theme-subscription-'))
console.log('Fixture:', dir)
const metadata = path.join(dir, 'subscription-proof.json')
const fixtureEnv = path.join(dir, 'fixture-env.json')
const profile = path.join(dir, 'profile')
const executable = compiled
  ? String(createRequire(import.meta.url)('electron'))
  : path.join(candidate, 'Contents/MacOS/Tavro')
const asar = path.join(candidate, 'Contents/Resources/app.asar')
const viewport = { width: 1440, height: 960 }
const evidence: Record<string, unknown> = {
  stage,
  model,
  viewport,
  syntheticAccounts: accounts.map((entry) => entry.email),
  steps: [],
  loads: []
}
const steps = evidence.steps as string[]
const loads = evidence.loads as unknown[]
type Runtime = {
  rpc: <T>(method: string, params?: unknown) => Promise<T>
  selection: (id: string) => Promise<CcSwitchSelection>
}
let app: ElectronApplication | undefined
let page: Page | undefined
const saved = (name: string) => path.join(output, name)
const snap = async (name: string, line: ReturnType<Page['locator']>) => {
  await page!.mouse.move(1, 1)
  await line.screenshot({
    path: saved(`${name}-toolbar.png`),
    caret: 'hide',
    animations: 'disabled'
  })
  await page!.screenshot({ path: saved(`${name}.png`), caret: 'hide', animations: 'disabled' })
}

async function start(env: Record<string, string>) {
  let bundleIdentity: Record<string, string> = {}
  if (!compiled) {
    assert.match(expectedAsar, /^[a-f0-9]{64}$/)
    const asarSha256 = digest(asar)
    assert.equal(asarSha256, expectedAsar)
    execFileSync('/usr/bin/codesign', ['--verify', '--strict', candidate], { timeout: 20000 })
    const signature = spawnSync('/usr/bin/codesign', ['-d', '--verbose=4', candidate], {
      encoding: 'utf8',
      timeout: 10000
    })
    assert.equal(signature.status, 0)
    const cdHash = /^CDHash=(.+)$/m.exec(signature.stderr)?.[1]
    assert.ok(cdHash)
    bundleIdentity = { cdHash, asarSha256 }
  }
  app = await _electron.launch({
    executablePath: executable,
    args: [
      ...(compiled
        ? getTavroElectronLaunchArgs(path.resolve('out/main/index.js'), false)
        : [...getElectronIsolatedKeychainArgs(), '-ApplePersistenceIgnoreState', 'YES']),
      '--disable-background-networking',
      '--proxy-server=127.0.0.1:9',
      '--proxy-bypass-list=localhost;127.0.0.1;[::1]',
      `--user-data-dir=${profile}`
    ],
    env,
    timeout: 45000
  })
  const identity = await app.evaluate(({ app, BrowserWindow }) => ({
    hidden: BrowserWindow.getAllWindows().every((w) => !w.isVisible()),
    packaged: app.isPackaged,
    version: app.getVersion(),
    executable: process.execPath,
    asar: app.getAppPath(),
    userData: app.getPath('userData'),
    home: app.getPath('home')
  }))
  assert.equal(identity.packaged, !compiled)
  assert.equal(identity.hidden, true)
  assert.equal(realpathSync(identity.executable), realpathSync(executable))
  assert.equal(realpathSync(identity.asar), compiled ? candidate : realpathSync(asar))
  assert.equal(realpathSync(identity.userData), realpathSync(profile))
  assert.equal(realpathSync(identity.home), realpathSync(path.join(profile, 'home')))
  loads.push({
    packaged: !compiled,
    hidden: true,
    isolatedHome: true,
    version: identity.version,
    candidate,
    ...bundleIdentity
  })
  page = await app.firstWindow()
  page.setDefaultTimeout(12000)
  await page.setViewportSize(viewport)
  return page
}
async function stop() {
  if (app) {
    try {
      assert.ok(
        await app.evaluate(({ BrowserWindow }) =>
          BrowserWindow.getAllWindows().every((w) => !w.isVisible())
        )
      )
    } finally {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile })
      app = undefined
      page = undefined
    }
  }
}
function runtimeFor(p: Page): Runtime {
  return {
    rpc: async <T,>(method: string, params?: unknown) => {
      const answer = await p.evaluate(
        ({ method, params }) =>
          window.api.runtime.call({ method, ...(params === undefined ? {} : { params }) }),
        { method, params }
      )
      if (!answer.ok) {
        throw new Error(JSON.stringify(answer))
      }
      return answer.result as T
    },
    selection: (id) => p.evaluate((id) => window.api.ccSwitch!.selection(id), id)
  }
}
async function reopen(env: Record<string, string>) {
  const p = await start(env)
  await p
    .locator('[data-worktree-id]')
    .filter({ hasText: 'picker-fixture-project' })
    .first()
    .click()
  return runtimeFor(p)
}
const controls = (tab: PickerTab) => subscriptionControls(page!, tab, saved)
const readEnv = (): Record<string, string> => JSON.parse(readFileSync(fixtureEnv, 'utf8'))
const readMeta = (): Meta => JSON.parse(readFileSync(metadata, 'utf8'))
const currentOptions = (runtime: Runtime, id: string) =>
  runtime.rpc<{ current: { model?: string; modelPicked?: true } }>('agentSession.options', {
    sessionId: id
  })

async function repaired() {
  const meta = readMeta()
  const runtime = await reopen(readEnv())
  const actual = controls(meta.actual)
  await actual.activate()
  await actual.read(true)
  await actual.readSource(accounts[0].email, 'legacy-restored')
  assert.equal((await currentOptions(runtime, meta.actual.sessionId)).current.modelPicked, true)
  await snap('legacy-restored', actual.toolbar)
  const control = controls(meta.control)
  await control.activate()
  await control.read(false)
  await control.readSource(accounts[0].email, 'source-only')
  await snap('source-only', control.toolbar)
  await control.account(accounts[1].email)
  await control.read(false)
  await expect
    .poll(async () => (await runtime.selection(meta.control.sessionId)).route?.providerId)
    .toBe('account:team')
  await control.pick()
  await control.read(true)
  await expect
    .poll(async () => (await currentOptions(runtime, meta.control.sessionId)).current.modelPicked)
    .toBe(true)
  await snap('first-pick-same-model', control.toolbar)
  await control.pick()
  await control.read(true)
  await control.account(accounts[0].email)
  await control.read(true)
  await expect
    .poll(async () => (await runtime.selection(meta.control.sessionId)).route?.providerId)
    .toBe('account:personal')
  steps.push(
    'The first fixed-app launch restored the historical pick. Both source-only account selections remained text. Clicking the currently displayed GPT-6.1-Sol created a capsule, clicking again and switching back to the other account kept it.'
  )
}
async function reopened() {
  const meta = readMeta()
  const again = await reopen(readEnv())
  const restarted = controls(meta.control)
  await restarted.activate()
  await restarted.read(true)
  await restarted.readSource(accounts[0].email, 'chat-reopened')
  assert.equal((await currentOptions(again, meta.control.sessionId)).current.modelPicked, true)
  await snap('chat-reopened', restarted.toolbar)
  await page!.getByRole('button', { name: 'Code 模式', exact: true }).click()
  const frame = page!.frameLocator('[data-code-mode] iframe')
  await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 60000 })
  const decline = frame.getByRole('button', { name: /No, I don.t trust/ })
  if (await decline.count()) {
    await decline.click()
  }
  await restarted.read(true)
  await restarted.readSource(accounts[0].email, 'code-reopened')
  await snap('code-reopened', restarted.toolbar)
  steps.push(
    'A second full application restart kept the selected model in Chat and in the Code sidebar with the real Monaco workbench mounted.'
  )
}
try {
  if (stage === 'prepare') {
    writeFileSync(fixtureEnv, JSON.stringify(prepareEnv(dir, candidate)), {
      mode: 0o600,
      flag: 'wx'
    })
    steps.push(
      'Prepared a private local profile with two synthetic subscription accounts and an offline scripted CLI.'
    )
  } else if (stage === 'seed') {
    await seedLegacy(dir, steps, evidence)
  } else if (stage === 'after') {
    await repaired()
  } else {
    await reopened()
  }
  if (compiled && page) {
    evidence.compiledFiles = await compiledFiles(page)
  }
  evidence.passed = true
} catch (error) {
  evidence.passed = false
  evidence.failure = String(error instanceof Error ? error.stack : error)
  if (page && !page.isClosed()) {
    evidence.failureUi = await page
      .locator('body')
      .ariaSnapshot({ timeout: 3000 })
      .catch(() => '')
  }
  process.exitCode = 1
} finally {
  try {
    await stop()
    evidence.electronClosed = Boolean(loads.length)
  } catch (error) {
    evidence.passed = false
    evidence.shutdownFailure = String(error)
    process.exitCode = 1
  } finally {
    writeFileSync(saved('result.json'), `${JSON.stringify(evidence, null, 2)}\n`)
  }
}
