import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { _electron, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import type {
  CcSwitchApp,
  CcSwitchRoute
} from '../../../../src/shared/cc-switch/cc-switch-types.ts'
import { getElectronIsolatedKeychainArgs } from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args.ts'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown.ts'
import { createCodeThemeFixture } from '../2026-11-28-code-themes-conversations/code-theme-fixture.ts'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime.ts'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes.ts'
import { createPickerNativeHistory } from '../2026-11-28-model-picker-repair/picker-electron-runtime.ts'

export const desktop = { width: 1440, height: 960 }
export const narrow = { width: 700, height: 760 }
const levels = ['low', 'medium', 'high', 'max']
export const gemini = {
  id: 'gemini-fixture-flash',
  displayName: 'Gemini Flash',
  reasoningLevels: levels
}
export const claude = {
  id: 'claude-sonnet-fixture',
  displayName: 'Claude Sonnet',
  reasoningLevels: levels
}
export const gpt = {
  id: 'gpt-fixture-control',
  displayName: 'GPT · 测试型号',
  reasoningLevels: levels
}
export const deepseek = {
  id: 'deepseek-fixture-r1',
  displayName: 'DeepSeek R1',
  reasoningLevels: levels
}
export const glm = {
  id: 'glm-5-fixture',
  displayName: 'GLM · 基础版',
  reasoningLevels: []
}
const other = { id: 'nebula-fixture', displayName: 'Fixture Nebula', reasoningLevels: [] }
export const remoteOnly = { id: 'deepseek-remote-only', displayName: 'DeepSeek · 接口返回型号' }
export const deepseekSource = { app: 'codex', id: 'fixture-deepseek', name: '本地模型网关 D' } as const
export const googleSource = {
  app: 'codex',
  id: 'fixture-google',
  name: 'Gemini 测试网关'
} as const
export const claudeSource = {
  app: 'claude',
  id: 'fixture-anthropic',
  name: '本地模型网关 C'
} as const
export const glmSource = { app: 'codex', id: 'fixture-glm', name: 'Fixture Source E' } as const
export const otherSource = { app: 'claude', id: 'fixture-other', name: 'Fixture Source F' } as const
const sources = [
  { app: 'codex', id: 'fixture-gpt', name: 'Fixture Source A', models: [gpt] },
  {
    ...googleSource,
    models: [
      gemini,
      gpt,
      ...Array.from({ length: 16 }, (_, index) => ({
        id: `gemini-fixture-${index + 1}`,
        displayName: `Gemini · 测试版本 ${index + 1}`,
        reasoningLevels: levels
      }))
    ]
  },
  { ...claudeSource, models: [claude, deepseek] },
  { ...deepseekSource, models: [deepseek] },
  { ...glmSource, models: [glm] },
  { ...otherSource, models: [other] }
] as const

export function sourceRoute(
  source: { app: CcSwitchApp; id: string },
  model: { id: string },
  effort?: string
): CcSwitchRoute {
  const providerId = `ccs-${createHash('sha256')
    .update(JSON.stringify([source.app, source.id]))
    .digest('hex')}`
  return { app: source.app, model: model.id, providerId, ...(effort ? { effort } : {}) }
}

function seedSources(databasePath: string, origin: string): void {
  const database = new DatabaseSync(databasePath)
  try {
    database.exec('DELETE FROM providers WHERE category IS NULL')
    const insert = database.prepare('INSERT INTO providers VALUES (?,?,?,?,?,?,?,?)')
    for (const [index, { app, id, name, models }] of sources.entries()) {
      const modelCatalog = { models }
      const fixtureKey = 'synthetic-provider-picker-only'
      const base = `${origin}/${id}/v1`
      const settings =
        app === 'claude'
          ? {
              env: { ANTHROPIC_AUTH_TOKEN: fixtureKey, ANTHROPIC_BASE_URL: base },
              modelCatalog
            }
          : {
              auth: { OPENAI_API_KEY: fixtureKey },
              config: `model=${JSON.stringify(models[0].id)}\nmodel_provider="fixture"\n[model_providers.fixture]\nbase_url=${JSON.stringify(base)}\nwire_api="responses"`,
              modelCatalog
            }
      insert.run(id, app, name, 0, index + 1, index + 2, JSON.stringify(settings), null)
    }
  } finally {
    database.close()
  }
}

type PickerContext = {
  renderer: Page
  runtime: Awaited<ReturnType<typeof createCodeThemeRuntime>>
  history: Awaited<ReturnType<typeof createPickerNativeHistory>>
  evidence: string
  profile: string
  restart: () => Promise<PickerContext>
}

export async function verifyPackagedPicker(
  build: string | undefined,
  destination: string | undefined,
  record: Record<string, unknown>,
  verify: (context: PickerContext) => Promise<void>,
  options: { offline?: boolean; emptyFailedCache?: boolean } = {}
): Promise<void> {
  assert.ok(
    build?.endsWith('.app') && destination,
    'Supply a Tavro .app and a new evidence directory'
  )
  const executable = path.resolve(build, 'Contents/MacOS/Tavro')
  assert.ok(existsSync(executable), 'The selected bundle has no Tavro executable')
  const evidence = path.resolve(destination)
  mkdirSync(path.dirname(evidence), { recursive: true })
  mkdirSync(evidence)

  const temporary = mkdtempSync('/private/tmp/dravion-code-theme-')
  const profile = path.join(temporary, 'profile')
  const tracker = createOwnedProcessTracker(temporary)
  let app: ElectronApplication | undefined
  let page: Page | undefined
  let failure: unknown
  const catalogReads: string[] = []
  const server = createServer((request, response) => {
    const source = sources.find(({ id }) => request.url === `/${id}/v1/models`)
    if (request.method !== 'GET' || !source) {
      response.writeHead(404).end()
      return
    }
    catalogReads.push(source.id)
    response.writeHead(404).end()
  })
  const keepAlive = setInterval(() => {}, 1_000)

  try {
    const fixtureBundle = path.join(temporary, 'Fixture Preparation.app')
    const executableDirectory = path.join(fixtureBundle, 'Contents/MacOS')
    mkdirSync(executableDirectory, { recursive: true })
    symlinkSync(executable, path.join(executableDirectory, 'Dravion'))
    symlinkSync(
      path.resolve(build, 'Contents/Resources'),
      path.join(fixtureBundle, 'Contents/Resources')
    )
    const fixture = createCodeThemeFixture(process.cwd(), fixtureBundle, temporary)
    await new Promise<void>((resolve, reject) =>
      server.once('error', reject).listen(0, '127.0.0.1', resolve)
    )
    const address = server.address()
    assert.ok(address && typeof address === 'object')
    seedSources(fixture.databasePath, `http://127.0.0.1:${address.port}`)
    const stateFile = path.join(profile, 'orca-data.json')
    const state = JSON.parse(readFileSync(stateFile, 'utf8'))
    state.settings.theme = 'light'
    for (const [agent, env] of Object.entries(state.settings.agentDefaultEnv)) {
      state.settings.agentDefaultEnv[agent] = Object.fromEntries(Object.entries(env as Record<string, string>).map(([key, value]) => [key.replace(/^ORCA_/, 'TAVRO_'), value]))
      const command = path.join(temporary, 'bin', agent)
      writeFileSync(command, readFileSync(command, 'utf8').replaceAll('ORCA_', 'TAVRO_'), { mode: 0o700 })
    }
    writeFileSync(path.join(profile, 'tavro-data.json'), JSON.stringify(state))
    rmSync(stateFile)
    const cli = path.join(temporary, 'codex-scripted-cli.mjs')
    const cliSource = readFileSync(cli, 'utf8')
    const laneEffort = 'supportedReasoningEfforts: []'
    assert.equal(cliSource.split(laneEffort).length, 2)
    writeFileSync(
      cli,
      cliSource.replace(laneEffort, `${laneEffort}, serviceTiers: [{ id: 'fast', name: 'Fast' }]`)
    )

    if (options.emptyFailedCache) {
      const directory = path.join(profile, 'official-model-catalogs')
      mkdirSync(directory, { recursive: true })
      writeFileSync(path.join(directory, 'openai.json'), JSON.stringify({
        version: 1, models: [], documents: [], error: 'network', nextCheckAt: Date.now() + 3_600_000
      }))
    }
    const launchPicker = async (): Promise<PickerContext> => {
      app = await _electron.launch({
      executablePath: executable,
      args: [
        ...getElectronIsolatedKeychainArgs(),
        '-ApplePersistenceIgnoreState',
        'YES',
        `--user-data-dir=${profile}`
      ],
      env: {
        ...fixture.env,
        TAVRO_USER_DATA_PATH: profile,
        TAVRO_AGENT_CACHE_DIR: path.join(profile, 'agent-cache'),
        TAVRO_BACKGROUND_LAUNCH: '1',
        TAVRO_E2E_HEADLESS: '1',
        ORCA_BACKGROUND_LAUNCH: '1',
        ORCA_E2E_HEADLESS: '1',
        NODE_ENV: 'development'
      },
      timeout: 45_000
    })
    if (options.offline) await app.evaluate(({session}) => {
      session.defaultSession.enableNetworkEmulation({offline: true})
    })
    const launch = await app.evaluate(({ app, BrowserWindow }) => ({
      home: app.getPath('home'),
      version: app.getVersion(),
      hidden: BrowserWindow.getAllWindows().every((window) => !window.isVisible())
    }))
    assert.equal(launch.hidden, true)
    assert.equal(launch.home, path.join(profile, 'home'))
    record.launch = { app: path.basename(build), version: launch.version, hidden: launch.hidden }
    const renderer = await app.firstWindow()
    page = renderer
    renderer.setDefaultTimeout(15_000)
    await renderer.setViewportSize(desktop)
    const runtime = await createCodeThemeRuntime(renderer, temporary, evidence)
    const history = await createPickerNativeHistory(runtime)
    return { renderer, runtime, history, evidence, profile, restart: async () => {
      await closeElectronAppForE2E(app!, { cleanupDaemonsForUserDataDir: profile })
      app = undefined
      return launchPicker()
    } }
    }
    await verify(await launchPicker())
    assert.deepEqual(catalogReads, [])
    assert.equal(
      await app!.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows().every((window) => !window.isVisible())
      ),
      true
    )
    record.passed = true
  } catch (error) {
    failure = error
    record.failure = String(error)
    if (page && !page.isClosed()) {
      try {
        record.shell = await page.locator('body').ariaSnapshot({ timeout: 5_000 })
        await page.screenshot({ path: path.join(evidence, 'failure.png'), timeout: 5_000 })
      } catch (captureError) {
        record.captureError = String(captureError)
      }
    }
  } finally {
    const cleanupErrors: string[] = []
    record.catalogReads = catalogReads
    if (server.listening) {
      await new Promise<void>((resolve) => {
        server.close(() => resolve())
        server.closeAllConnections()
      })
    }
    const noteCleanupError = (error: unknown) => cleanupErrors.push(String(error))
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile }).catch(
        noteCleanupError
      )
    }
    record.cleanup = await tracker.cleanup(profile).catch(noteCleanupError)
    if (cleanupErrors.length) {
      record.cleanupErrors = cleanupErrors
      record.passed = false
      failure ??= new Error(cleanupErrors.join('\n'))
    }
    rmSync(temporary, { recursive: true, force: true })
    record.temporaryRemoved = !existsSync(temporary)
    writeFileSync(path.join(evidence, 'result.json'), `${JSON.stringify(record, null, 2)}\n`)
    clearInterval(keepAlive)
  }
  if (failure) {
    throw failure
  }
  console.log(JSON.stringify({ passed: record.passed, evidence }))
}
