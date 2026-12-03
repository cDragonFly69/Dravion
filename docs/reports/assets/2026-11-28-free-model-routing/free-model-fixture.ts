import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { createPickerElectronFixture } from '../2026-11-28-model-picker-repair/picker-electron-fixture'

export function createFreeModelFixture(root: string, build: string, temporary: string) {
  const fixture = createPickerElectronFixture(root, build, temporary)
  const database = new DatabaseSync(fixture.databasePath)
  try {
    const row = database
      .prepare('SELECT settings_config FROM providers WHERE app_type = ? AND id = ?')
      .get('codex', 'api-2')!
    const settings = JSON.parse(String(row.settings_config))
    settings.config = settings.config.replace(
      'https://fixture.invalid/v1',
      'https://second-fixture.invalid/v1'
    )
    database
      .prepare('UPDATE providers SET settings_config = ? WHERE app_type = ? AND id = ?')
      .run(JSON.stringify(settings), 'codex', 'api-2')
  } finally {
    database.close()
  }
  const originalDatabase = readFileSync(fixture.databasePath)
  copyFileSync(
    path.join(root, 'docs/reports/assets/2026-11-28-free-model-routing/routing-scripted-codex.mjs'),
    path.join(temporary, 'codex-scripted-cli.mjs')
  )
  copyFileSync(
    path.join(
      root,
      'docs/reports/assets/2026-11-28-free-model-routing/routing-scripted-claude.mjs'
    ),
    path.join(temporary, 'claude-scripted-cli.mjs')
  )
  const seedPath = path.join(fixture.profile, 'orca-data.json')
  const seed = JSON.parse(readFileSync(seedPath, 'utf8'))
  Object.assign(seed.settings, {
    nativeChatAutoName: false,
    pluginSystemEnabled: false,
    theme: 'light'
  })
  seed.settings.agentCmdOverrides = {}
  for (const agent of ['codex', 'claude']) {
    seed.settings.agentDefaultEnv[agent].PATH = `${path.join(temporary, 'bin')}:/usr/bin:/bin`
  }
  Object.assign(seed.settings.agentDefaultEnv.codex, {
    ORCA_FREE_MODEL_STORE: path.join(temporary, 'native-history.json'),
    OPENAI_API_KEY: 'fixture-ambient-key'
  })
  const accountHomes = Object.fromEntries(
    ['alpha', 'beta'].map((id) => [id, path.join(fixture.profile, 'codex-accounts', id, 'home')])
  )
  seed.settings.codexManagedAccounts = Object.entries(accountHomes).map(([id, home]) => {
    mkdirSync(home, { recursive: true })
    writeFileSync(path.join(home, '.orca-managed-home'), `${id}\n`)
    return {
      id,
      email: `${id}@example.test`,
      managedHomePath: home,
      managedHomeRuntime: 'host',
      createdAt: 1,
      updatedAt: 1,
      lastAuthenticatedAt: 1
    }
  })
  const claudeHomes = Object.fromEntries(
    ['alpha', 'beta'].map((id) => [id, path.join(fixture.profile, 'claude-profiles', id, 'home')])
  )
  seed.settings.claudeManagedAccounts = Object.entries(claudeHomes).map(([id, home]) => {
    mkdirSync(home, { recursive: true })
    writeFileSync(
      path.join(home, '.claude.json'),
      JSON.stringify({
        oauthAccount: { emailAddress: `claude-${id}@example.test` },
        hasCompletedOnboarding: true
      })
    )
    return {
      id,
      email: `claude-${id}@example.test`,
      managedAuthPath: home,
      managedAuthRuntime: 'host',
      authMethod: 'subscription-oauth',
      createdAt: 1,
      updatedAt: 1,
      lastAuthenticatedAt: 1
    }
  })
  writeFileSync(seedPath, JSON.stringify(seed))
  return { fixture, originalDatabase, accountHomes, claudeHomes }
}
