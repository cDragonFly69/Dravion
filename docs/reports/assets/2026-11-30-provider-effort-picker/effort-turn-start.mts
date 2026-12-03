import assert from 'node:assert/strict'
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
import { _electron, expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { createCodeThemeFixture } from '../2026-11-28-code-themes-conversations/code-theme-fixture.ts'
import { createCodeThemeRuntime } from '../2026-11-28-code-themes-conversations/code-theme-runtime.ts'
import { createOwnedProcessTracker } from '../2026-11-28-code-themes-conversations/code-theme-processes.ts'
import { createPickerNativeHistory } from '../2026-11-28-model-picker-repair/picker-electron-runtime.ts'
import {
  getElectronIsolatedKeychainArgs,
  getOrcaElectronLaunchArgs
} from '../../../../tests/e2e/desktop/electron-fixtures/electron-launch-args.ts'
import { closeElectronAppForE2E } from '../../../../tests/e2e/desktop/electron-fixtures/electron-process-shutdown.ts'

const [build, destination] = process.argv.slice(2)
assert.ok(build && destination, 'Supply a new build and a new evidence directory')
assert.equal(existsSync(destination), false)
mkdirSync(destination, { recursive: true })
const temporary = mkdtempSync('/private/tmp/dravion-code-theme-')
const profile = path.join(temporary, 'profile')
const isolatedPath = [path.join(temporary, 'bin'), '/usr/bin', '/bin', '/usr/sbin', '/sbin'].join(
  path.delimiter
)
const framesPath = path.join(temporary, 'sent-options.jsonl')
const tracker = createOwnedProcessTracker(temporary)
const record: Record<string, unknown> = { passed: false }
const keepAlive = setInterval(() => {}, 1_000)
const gpt = { id: 'gpt-6.1-sol', name: 'GPT-6.1-Sol' }
const unsupported = { id: 'fixture-no-thinking', name: 'Fixture No Thinking' }
const promptPrefix = 'Synthetic thinking and speed verification'
let app: ElectronApplication | undefined
let page: Page | undefined
let failure: unknown

function applicationFixture() {
  if (!build.endsWith('.app')) {
    return createCodeThemeFixture(process.cwd(), path.resolve(build), temporary)
  }
  // The legacy fixture checks the old app name. Only setup sees this disposable alias.
  const alias = path.join(temporary, 'Fixture Setup.app')
  mkdirSync(path.join(alias, 'Contents/MacOS'), { recursive: true })
  symlinkSync(
    path.resolve(build, 'Contents/MacOS/Tavro'),
    path.join(alias, 'Contents/MacOS/Dravion')
  )
  symlinkSync(path.resolve(build, 'Contents/Resources'), path.join(alias, 'Contents/Resources'))
  return createCodeThemeFixture(process.cwd(), alias, temporary)
}

function configureStockCommandLookup() {
  const settingsPath = path.join(profile, 'orca-data.json')
  const data = JSON.parse(readFileSync(settingsPath, 'utf8'))
  delete data.settings.agentCmdOverrides.codex
  data.settings.agentDefaultEnv.codex.PATH = isolatedPath
  writeFileSync(settingsPath, JSON.stringify(data))
}

function configureSource(databasePath: string) {
  const db = new DatabaseSync(databasePath)
  try {
    const key = ['codex', 'api-1'] as const
    const row = db
      .prepare('SELECT settings_config FROM providers WHERE app_type = ? AND id = ?')
      .get(...key)
    assert.equal(typeof row?.settings_config, 'string')
    const settings = JSON.parse(String(row?.settings_config))
    settings.modelCatalog.models.push({ id: gpt.id, displayName: gpt.name })
    settings.modelCatalog.models.push({
      id: unsupported.id,
      displayName: unsupported.name,
      reasoningLevels: []
    })
    db.prepare('UPDATE providers SET settings_config = ? WHERE app_type = ? AND id = ?').run(
      JSON.stringify(settings),
      ...key
    )
  } finally {
    db.close()
  }
}

function configureCli() {
  const cliPath = path.join(temporary, 'codex-scripted-cli.mjs')
  let source = readFileSync(cliPath, 'utf8')
  function replaceOnce(from: string, to: string) {
    assert.equal(source.split(from).length, 2, `Fixture contract changed: ${from}`)
    source = source.replace(from, to)
  }
  const cliRows = [gpt, unsupported].map(({ id, name }) => ({
    model: id,
    displayName: name,
    supportedReasoningEfforts: ['low', 'medium', 'high'].map((reasoningEffort) => ({
      reasoningEffort
    })),
    serviceTiers: [{ id: 'fast', name: 'Fast' }]
  }))
  replaceOnce(
    'supportedReasoningEfforts: []\n          }',
    `supportedReasoningEfforts: []\n          }, ${JSON.stringify(cliRows).slice(1, -1)}`
  )
  replaceOnce(
    "model: 'lane-model' })",
    "model: frame.params?.model ?? 'lane-model', modelProvider: frame.params?.modelProvider })"
  )
  replaceOnce(
    'async function runTurn(clientUserMessageId) {',
    'async function runTurn(clientUserMessageId, finishWithoutApproval = false) {'
  )
  replaceOnce(
    '  const answered = new Promise((resolve) => {',
    "  if (finishWithoutApproval) return endTurn('completed')\n  const answered = new Promise((resolve) => {"
  )
  replaceOnce(
    '      return void runTurn(frame.params.clientUserMessageId)',
    [
      `      if (JSON.stringify(frame.params.input).includes(${JSON.stringify(promptPrefix)})) {`,
      '        const { model, effort, serviceTier, collaborationMode } = frame.params',
      `        appendFileSync(${JSON.stringify(framesPath)}, JSON.stringify({`,
      '          model, effort: effort ?? null, serviceTier, reasoningEffort: collaborationMode?.settings?.reasoning_effort ?? null',
      '        }) + "\\n")',
      '        return void runTurn(frame.params.clientUserMessageId, true)',
      '      }',
      '      return void runTurn(frame.params.clientUserMessageId)'
    ].join('\n')
  )
  writeFileSync(cliPath, `import { appendFileSync } from 'node:fs'\n${source}`)
}

try {
  const fixture = applicationFixture()
  configureStockCommandLookup()
  configureSource(fixture.databasePath)
  configureCli()
  app = await _electron.launch({
    ...(fixture.packaged ? { executablePath: path.resolve(build, 'Contents/MacOS/Tavro') } : {}),
    args: fixture.packaged
      ? [
          ...getElectronIsolatedKeychainArgs(),
          '-ApplePersistenceIgnoreState',
          'YES',
          `--user-data-dir=${profile}`
        ]
      : getOrcaElectronLaunchArgs(path.join(fixture.application, 'out/main/index.js'), false),
    env: {
      ...fixture.env,
      PATH: isolatedPath,
      ORCA_BACKGROUND_LAUNCH: '1',
      ORCA_E2E_HEADLESS: '1',
      NODE_ENV: 'development'
    },
    timeout: 45_000
  })
  const launch = await app.evaluate(({ app, BrowserWindow }) => ({
    version: app.getVersion(),
    hidden: BrowserWindow.getAllWindows().every((window) => !window.isVisible())
  }))
  assert.equal(launch.hidden, true)
  record.launch = launch
  const renderer = await app.firstWindow()
  page = renderer
  renderer.setDefaultTimeout(15_000)
  await renderer.setViewportSize({ width: 1440, height: 960 })
  const runtime = await createCodeThemeRuntime(renderer, temporary, destination)
  const { tab, sessionId } = await createPickerNativeHistory(runtime)
  const pane = runtime.pane(tab)
  const dialog = renderer.getByRole('dialog')
  const route = async () => (await runtime.selection(sessionId)).route
  const slider = dialog.getByRole('slider', { name: '思考', exact: true })
  const fast = dialog.getByRole('button', { name: '快速', exact: true })
  const selectedSource = 'Fixture Codex API 01'
  const openModels = async () => {
    await pane.getByRole('button', { name: /^模型/ }).click()
    await expect(dialog.getByRole('combobox')).toBeVisible()
  }
  const closeMenu = async () => {
    await renderer.mouse.move(1, 1)
    await expect(renderer.locator('[data-slot="tooltip-content"]')).toHaveCount(0)
    await renderer.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }
  const selectModel = async (selected: typeof gpt) => {
    const search = dialog.getByRole('combobox')
    await search.fill(selected.id)
    await dialog.getByRole('option').filter({ hasText: selected.name }).click()
    await expect.poll(async () => (await route())?.model).toBe(selected.id)
    await search.clear()
  }
  const setEffort = async (level: string, persisted?: string) => {
    await dialog.locator(`[data-effort-level="${level}"]`).click()
    await expect.poll(async () => (await route())?.effort).toBe(persisted)
  }
  const setFast = async (enabled: boolean) => {
    await expect(fast).toBeEnabled()
    const from = String(!enabled)
    await expect(fast).toHaveAttribute('aria-pressed', from)
    await expect(fast.locator('svg')).toHaveAttribute('fill', enabled ? 'none' : 'currentColor')
    await fast.click()
    await expect(fast).toHaveAttribute('aria-pressed', String(enabled))
    await expect(fast.locator('svg')).toHaveAttribute('fill', enabled ? 'currentColor' : 'none')
  }
  const readFrames = () =>
    existsSync(framesPath)
      ? readFileSync(framesPath, 'utf8')
          .trim()
          .split('\n')
          .filter(Boolean)
          .map((line) => JSON.parse(line))
      : []
  const send = async (step: number) => {
    await runtime.editor(tab).fill(`${promptPrefix} ${step}`)
    await pane.getByRole('button', { name: '发送', exact: true }).click()
    await expect.poll(() => readFrames().length, { timeout: 20_000 }).toBe(step)
    await expect.poll(async () => (await runtime.selection(sessionId)).canChange).toBe(true)
  }

  await pane.getByRole('button', { name: /^API/ }).click()
  await dialog.locator('button[data-model-brand="openai"]').click()
  await dialog.getByRole('button', { name: selectedSource, exact: true }).click()
  await expect(dialog.getByRole('combobox')).toBeVisible()
  await expect(slider).toHaveAttribute('aria-disabled', 'true')
  assert.equal(await route(), null)
  await selectModel(unsupported)
  await expect(slider).toHaveAttribute('aria-disabled', 'true')
  await expect(dialog.locator('[data-effort-level]')).toHaveCount(0)
  await selectModel(gpt)
  await expect(slider).not.toHaveAttribute('aria-disabled', 'true')
  const levels = await dialog
    .locator('[data-effort-level]')
    .evaluateAll((items) => items.map((item) => item.getAttribute('data-effort-level')))
  assert.deepEqual(levels, ['default', 'low', 'medium', 'high'])
  await setEffort('high', 'high')
  await setFast(true)
  await runtime.shot('fast-on')
  await closeMenu()
  await send(1)

  await openModels()
  await setEffort('default')
  await setFast(false)
  await closeMenu()
  await send(2)
  const frames = readFrames()
  assert.deepEqual(frames, [
    { model: gpt.id, effort: 'high', serviceTier: 'fast', reasoningEffort: 'high' },
    { model: gpt.id, effort: null, serviceTier: 'default', reasoningEffort: null }
  ])
  record.providerCapabilityWasMissing = true
  record.explicitNoEffortWasDisabled = true
  record.cliLevels = levels
  record.turnStart = frames
  record.passed = true
} catch (error) {
  failure = error
  record.failure = String(error)
  await page
    ?.getByText('详情', { exact: true })
    .last()
    .click({ timeout: 1_000 })
    .catch(() => {})
  record.shell = await page
    ?.locator('body')
    .ariaSnapshot({ timeout: 3_000 })
    .catch(() => undefined)
  await page
    ?.screenshot({ path: path.join(destination, 'failure.png'), timeout: 5_000 })
    .catch(() => {})
} finally {
  try {
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: profile })
    }
  } finally {
    record.cleanup = await tracker.cleanup(profile)
    rmSync(temporary, { recursive: true, force: true })
    record.temporaryRemoved = !existsSync(temporary)
    writeFileSync(path.join(destination, 'result.json'), `${JSON.stringify(record, null, 2)}\n`)
    clearInterval(keepAlive)
  }
}
if (failure) {
  throw failure
}
console.log(JSON.stringify({ passed: record.passed, evidence: destination }))
