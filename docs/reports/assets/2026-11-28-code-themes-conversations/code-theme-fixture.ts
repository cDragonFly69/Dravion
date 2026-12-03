import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'
import { parse, type ParseError } from 'jsonc-parser'
import { nativeChatPreferenceFor } from '../../../../src/shared/agent-launch/choices/structured-native-chat-launch-route'
import type { ChatUiLaunchTipAudience } from '../../../../src/shared/feature-education/chat-ui-launch-tip-audience'
import { DEFAULT_LOCAL_TAVRO_PROFILE_ID } from '../../../../src/shared/tavro-profiles/tavro-profiles'
import { createPickerElectronFixture } from '../2026-11-28-model-picker-repair/picker-electron-fixture'

export const FIXTURE_THEME = 'Dravion Fixture Night'
export const FIXTURE_BACKGROUND = 'rgb(20, 34, 49)'

export function createCodeThemeFixture(root: string, build: string, temporary: string) {
  const fixture = createPickerElectronFixture(root, build, temporary)
  const statePath = path.join(fixture.profile, 'orca-data.json')
  const state = JSON.parse(readFileSync(statePath, 'utf8'))
  const settings = {
    ...state.settings,
    nativeChatProviders: { ...state.settings.nativeChatProviders, codex: true }
  }
  // This current-format synthetic profile must not recarry the retired Chat UI switch.
  const chatUiLaunchTipAudience: ChatUiLaunchTipAudience = {
    version: 1,
    membership: 'excluded',
    basis: 'new-profile'
  }
  assert.equal(nativeChatPreferenceFor(settings, 'codex'), true)
  writeFileSync(statePath, JSON.stringify({ ...state, settings, chatUiLaunchTipAudience }, null, 2))
  const pin = JSON.parse(readFileSync(path.join(root, 'config/code-server-runtime.json'), 'utf8'))
  const runtime = fixture.packaged
    ? path.join(build, 'Contents/Resources', pin.packagedDirectory)
    : path.join(root, pin.runtimeDirectory)
  assert.ok(existsSync(path.join(runtime, 'lib/node')), `Missing Code runtime: ${runtime}`)
  if (!fixture.packaged) {
    const destination = path.join(fixture.application, pin.runtimeDirectory)
    mkdirSync(path.dirname(destination), { recursive: true })
    symlinkSync(runtime, destination)
  }
  // Adapt only the disposable copy of the existing scripted CLI for two distinct turns.
  const cli = path.join(temporary, 'codex-scripted-cli.mjs')
  let source = `import { randomUUID } from 'node:crypto'\n${readFileSync(cli, 'utf8')}`
  const replacements = [
    ["const turnId = 'wsl-lane-codex-turn'", "let turnId = 'fixture-turn-not-started'"],
    ["case 'turn/start':", "case 'turn/start':\n      turnId = `fixture-turn-${randomUUID()}`"],
    ["'wsl-user'", '`${turnId}-user`'],
    ["'wsl-reply'", '`${turnId}-reply`'],
    ["'wsl-command'", '`${turnId}-command`'],
    ["'wsl-approval'", '`${turnId}-approval`']
  ] as const
  for (const [from, to] of replacements) {
    assert.ok(source.includes(from), `Scripted CLI contract changed: ${from}`)
    source = source.replaceAll(from, to)
  }
  writeFileSync(cli, source)
  return {
    ...fixture,
    env: { ...fixture.env, WORKBUDDY_APP_PATH: path.join(temporary, 'missing-workbuddy.app') },
    runtime,
    temporary
  }
}

export type CodeThemeFixture = ReturnType<typeof createCodeThemeFixture>

export function installFixtureTheme(fixture: CodeThemeFixture, project: string, evidence: string) {
  const key = createHash('sha256')
    .update(`local\0${realpathSync(project)}`)
    .digest('hex')
  const profile = path.join(
    fixture.profile,
    'profiles',
    DEFAULT_LOCAL_TAVRO_PROFILE_ID,
    'code-workbench',
    key
  )
  const extensionRoot = path.join(fixture.temporary, 'fixture-theme-vsix')
  const extension = path.join(extensionRoot, 'extension')
  mkdirSync(extension, { recursive: true })
  writeFileSync(
    path.join(extension, 'package.json'),
    JSON.stringify(
      {
        name: 'code-theme-verification',
        publisher: 'dravion-test',
        version: '1.0.0',
        displayName: 'Dravion Theme Verification',
        engines: { vscode: '^1.100.0' },
        license: 'MIT',
        categories: ['Themes'],
        contributes: {
          themes: [{ label: FIXTURE_THEME, uiTheme: 'vs-dark', path: './theme.json' }]
        }
      },
      null,
      2
    )
  )
  writeFileSync(
    path.join(extension, 'theme.json'),
    JSON.stringify(
      {
        name: FIXTURE_THEME,
        type: 'dark',
        colors: { 'editor.background': '#142231', 'editor.foreground': '#e4edf5' },
        tokenColors: []
      },
      null,
      2
    )
  )
  writeFileSync(
    path.join(extensionRoot, '[Content_Types].xml'),
    '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="json" ContentType="application/json"/><Default Extension="vsixmanifest" ContentType="text/xml"/></Types>'
  )
  writeFileSync(
    path.join(extensionRoot, 'extension.vsixmanifest'),
    '<?xml version="1.0"?><PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011"><Metadata><Identity Language="en-US" Id="code-theme-verification" Version="1.0.0" Publisher="dravion-test"/><DisplayName>Dravion Theme Verification</DisplayName><Description xml:space="preserve">Offline synthetic color theme</Description><Properties><Property Id="Microsoft.VisualStudio.Code.Engine" Value="^1.100.0"/></Properties></Metadata><Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation><Dependencies/><Assets><Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/></Assets></PackageManifest>'
  )
  const vsix = path.join(fixture.temporary, 'code-theme-verification.vsix')
  execFileSync('/usr/bin/zip', ['-qr', vsix, '.'], { cwd: extensionRoot, timeout: 15_000 })
  const config = path.join(fixture.temporary, 'theme-install.yaml')
  writeFileSync(config, '{}\n')
  const output = execFileSync(
    path.join(fixture.runtime, 'lib/node'),
    [
      path.join(fixture.runtime, 'out/node/entry.js'),
      '--install-extension',
      vsix,
      '--extensions-dir',
      path.join(profile, 'extensions'),
      '--user-data-dir',
      path.join(profile, 'user-data'),
      '--config',
      config
    ],
    { env: fixture.env, encoding: 'utf8', timeout: 60_000 }
  )
  writeFileSync(path.join(evidence, 'theme-extension-install.txt'), output, { flag: 'wx' })
  return {
    profile,
    settings: path.join(profile, 'user-data/User/settings.json'),
    vsixSha256: createHash('sha256').update(readFileSync(vsix)).digest('hex'),
    installOutput: output
  }
}

export function readThemeSetting(settings: string): string | null {
  if (!existsSync(settings)) {
    return null
  }
  const errors: ParseError[] = []
  const value = parse(readFileSync(settings, 'utf8'), errors) as Record<string, unknown>
  assert.deepEqual(errors, [], 'Native Code settings must be valid JSONC')
  const selected = value['workbench.colorTheme']
  assert.ok(selected === undefined || typeof selected === 'string')
  return selected ?? null
}
