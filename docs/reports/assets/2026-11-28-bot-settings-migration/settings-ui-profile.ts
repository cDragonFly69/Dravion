import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { getE2ECompletedOnboardingProfile } from '../../../../tests/e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'
import { createElectronHomeIsolation } from '../../../../tests/e2e/desktop/electron-fixtures/electron-home-isolation'

export function seedBotSettingsProfile(profile: string) {
  const seed = getE2ECompletedOnboardingProfile()
  writeFileSync(
    path.join(profile, 'orca-data.json'),
    JSON.stringify({
      ...seed,
      ui: { ...seed.ui, rightSidebarOpen: false },
      settings: { ...seed.settings, theme: 'dark', uiLanguage: 'zh', experimentalAppRail: true }
    })
  )
  const isolation = createElectronHomeIsolation({
    inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'zh_CN.UTF-8' },
    launchEnv: {},
    extraEnv: {},
    userDataDir: profile
  })
  mkdirSync(path.join(isolation.isolatedHome, '.cc-switch'))
  const databasePath = path.join(isolation.isolatedHome, '.cc-switch/cc-switch.db')
  const database = new DatabaseSync(databasePath)
  database.exec(
    'CREATE TABLE providers (id TEXT, app_type TEXT, name TEXT, is_current INTEGER, sort_index INTEGER, created_at INTEGER, settings_config TEXT, category TEXT)'
  )
  for (const agent of ['claude', 'codex']) {
    const count = agent === 'claude' ? 18 : 14
    const officialName = agent === 'claude' ? 'Claude Official' : 'OpenAI Official'
    database
      .prepare('INSERT INTO providers VALUES (?,?,?,?,?,?,?,?)')
      .run(
        'official',
        agent,
        officialName,
        0,
        0,
        1,
        JSON.stringify(agent === 'claude' ? { env: {} } : { auth: {}, config: '' }),
        'official'
      )
    for (let index = 1; index < count; index++) {
      const settings =
        agent === 'claude'
          ? {
              env: {
                ANTHROPIC_AUTH_TOKEN: 'fixture-only-not-a-real-key',
                ANTHROPIC_BASE_URL: 'https://fixture.invalid',
                ANTHROPIC_DEFAULT_FABLE_MODEL: 'fixture-fable',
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
                    id: 'fixture-model',
                    displayName: '定制 Codex',
                    reasoningLevels: ['low', 'high']
                  }
                ]
              }
            }
      database
        .prepare('INSERT INTO providers VALUES (?,?,?,?,?,?,?,?)')
        .run(
          `api-${index}`,
          agent,
          index === count - 1 ? '配置待补全' : `Fixture API ${String(index).padStart(2, '0')}`,
          index === 1 ? 1 : 0,
          index,
          index + 1,
          JSON.stringify(index === count - 1 ? { env: {} } : settings),
          null
        )
    }
  }
  database.close()
  const originalDatabase = readFileSync(databasePath)
  return { isolation, databasePath, originalDatabase }
}
