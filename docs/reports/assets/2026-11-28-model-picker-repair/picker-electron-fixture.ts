import assert from 'node:assert/strict'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { quotePosixShell } from '../../../../src/shared/shell/launch/shell-argument-quoting'
import { getE2ECompletedOnboardingProfile } from '../../../../tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import { createElectronHomeIsolation } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'

export const PICKER_FIXTURE_MODELS = { codex: 'fixture-model', claude: 'fixture-fable' } as const
export const PICKER_FIXTURE_COUNTS = { codex: 14, claude: 18 } as const
export const PICKER_FIXTURE_SOURCES = {
  codex: 'Fixture Codex API 01',
  claude: 'Fixture Claude API 01'
} as const

export const PICKER_CLI_FIXTURES = {
  codex: 'src/main/codex/__fixtures__/codex-app-server-scripted-cli.mjs',
  claude: 'src/main/claude/__fixtures__/claude-agent-sdk-scripted-cli.mjs'
} as const

function createProviders(databasePath: string): void {
  const database = new DatabaseSync(databasePath)
  try {
    database.exec(
      'CREATE TABLE providers (id TEXT, app_type TEXT, name TEXT, is_current INTEGER, sort_index INTEGER, created_at INTEGER, settings_config TEXT, category TEXT)'
    )
    const insert = database.prepare('INSERT INTO providers VALUES (?,?,?,?,?,?,?,?)')
    for (const agent of ['claude', 'codex'] as const) {
      insert.run(
        'official',
        agent,
        agent === 'claude' ? 'Claude Official' : 'OpenAI Official',
        0,
        0,
        1,
        JSON.stringify(agent === 'claude' ? { env: {} } : { auth: {}, config: '' }),
        'official'
      )
      for (let index = 1; index < PICKER_FIXTURE_COUNTS[agent]; index++) {
        const settings =
          agent === 'claude'
            ? {
                env: {
                  ANTHROPIC_AUTH_TOKEN: 'fixture-only-not-a-real-key',
                  ANTHROPIC_BASE_URL: 'https://fixture.invalid',
                  ANTHROPIC_DEFAULT_FABLE_MODEL: PICKER_FIXTURE_MODELS.claude,
                  ANTHROPIC_DEFAULT_FABLE_MODEL_NAME: '定制 Fable'
                }
              }
            : {
                auth: { OPENAI_API_KEY: 'fixture-only-not-a-real-key' },
                config:
                  'model="fixture-model"\nmodel_provider="fixture"\n[model_providers.fixture]\nbase_url="https://fixture.invalid/v1"\nwire_api="responses"',
                modelCatalog: {
                  models: [
                    {
                      id: PICKER_FIXTURE_MODELS.codex,
                      displayName: '定制 Codex',
                      reasoningLevels: ['low', 'high']
                    }
                  ]
                }
              }
        const incomplete = index === PICKER_FIXTURE_COUNTS[agent] - 1
        insert.run(
          `api-${index}`,
          agent,
          incomplete
            ? '配置待补全'
            : `Fixture ${agent === 'claude' ? 'Claude' : 'Codex'} API ${String(index).padStart(2, '0')}`,
          index === 1 ? 1 : 0,
          index,
          index + 1,
          JSON.stringify(incomplete ? { env: {} } : settings),
          null
        )
      }
    }
  } finally {
    database.close()
  }
}

export function createPickerElectronFixture(root: string, build: string, temporary: string) {
  assert.equal(process.platform, 'darwin', 'This hidden .app verification targets macOS.')
  const profile = path.join(temporary, 'profile')
  const bin = path.join(temporary, 'bin')
  const reports = path.join(temporary, 'provider-reports')
  for (const directory of [profile, bin, reports]) {
    mkdirSync(directory)
  }
  const isolation = createElectronHomeIsolation({
    inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'zh_CN.UTF-8' },
    launchEnv: {},
    extraEnv: {},
    userDataDir: profile
  })
  const commands = { codex: path.join(bin, 'codex'), claude: path.join(bin, 'claude') }
  for (const agent of ['codex', 'claude'] as const) {
    const script = path.join(temporary, `${agent}-scripted-cli.mjs`)
    copyFileSync(path.join(root, PICKER_CLI_FIXTURES[agent]), script)
    const reportVariable =
      agent === 'codex' ? 'ORCA_CODEX_CONTRACT_REPORT_PATH' : 'ORCA_SDK_CONTRACT_REPORT_PATH'
    writeFileSync(
      commands[agent],
      `#!/bin/sh\nexport ${reportVariable}=${quotePosixShell(path.join(reports, agent))}-\${ORCA_AGENT_SESSION_ID:-probe}-$$.json\nexec ${quotePosixShell(process.execPath)} ${quotePosixShell(script)} "$@"\n`,
      { mode: 0o700 }
    )
  }
  const ack = path.join(temporary, 'codex-reply-allowed')
  writeFileSync(ack, 'Synthetic history may complete its scripted reply.\n')
  const codexHome = path.join(isolation.isolatedHome, '.codex')
  const claudeHome = path.join(isolation.isolatedHome, '.claude')
  for (const directory of [codexHome, claudeHome]) {
    mkdirSync(directory)
  }
  writeFileSync(path.join(codexHome, 'config.toml'), 'model = "lane-model"\n')
  const seed = getE2ECompletedOnboardingProfile()
  writeFileSync(
    path.join(profile, 'orca-data.json'),
    JSON.stringify({
      ...seed,
      ui: { ...seed.ui, rightSidebarOpen: false },
      settings: {
        ...seed.settings,
        telemetry: { ...seed.settings.telemetry, optedIn: false },
        theme: 'dark',
        uiLanguage: 'zh',
        experimentalAppRail: true,
        nativeChatResumeWorkOnRestart: false,
        nativeChatPermissionMode: 'ask',
        tabAutoGenerateTitle: false,
        agentCmdOverrides: commands,
        agentDefaultEnv: {
          codex: {
            CODEX_HOME: codexHome,
            ORCA_CODEX_CONTRACT_ACK_PATH: ack,
            ORCA_CODEX_CONTRACT_TIMEOUT_MS: '300000'
          },
          claude: { CLAUDE_CONFIG_DIR: claudeHome, ORCA_SDK_CONTRACT_TIMEOUT_MS: '300000' }
        }
      }
    })
  )
  mkdirSync(path.join(isolation.isolatedHome, '.cc-switch'))
  const databasePath = path.join(isolation.isolatedHome, '.cc-switch/cc-switch.db')
  createProviders(databasePath)
  const packaged = build.endsWith('.app')
  let application = build
  if (!packaged) {
    const output = existsSync(path.join(build, 'main/index.js')) ? build : path.join(build, 'out')
    assert.ok(existsSync(path.join(output, 'main/index.js')), `Missing compiled main: ${output}`)
    application = path.join(temporary, 'application')
    mkdirSync(application)
    copyFileSync(path.join(root, 'package.json'), path.join(application, 'package.json'))
    symlinkSync(output, path.join(application, 'out'))
    for (const directory of ['node_modules', 'resources', 'src', 'config', 'cloud', 'native']) {
      symlinkSync(path.join(root, directory), path.join(application, directory))
    }
  } else {
    assert.ok(existsSync(path.join(build, 'Contents/MacOS/Dravion')))
  }
  return {
    application,
    packaged,
    profile,
    isolation,
    reports,
    databasePath,
    originalDatabase: readFileSync(databasePath),
    env: { ...isolation.env, PATH: `${bin}${path.delimiter}${isolation.env.PATH}` }
  }
}
