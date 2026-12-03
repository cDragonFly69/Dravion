import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import SyncDatabase from '../sqlite/sync-database'
import {
  listCcSwitchProviders,
  resolveCcSwitchProvider,
  resolveCcSwitchCliProvider
} from './cc-switch-provider'

test('CC Switch resolves only the chosen client, provider and model without editing the source', async () => {
  const root = await mkdtemp(join(tmpdir(), 'tavro-cc-switch-'))
  const path = join(root, 'cc-switch.db')
  try {
    const database = new SyncDatabase(path)
    database.exec(`CREATE TABLE providers (
      id TEXT, app_type TEXT, name TEXT, is_current INTEGER, sort_index INTEGER,
      created_at INTEGER, settings_config TEXT, category TEXT, PRIMARY KEY(id, app_type)
    )`)
    const insert = database.prepare(
      'INSERT INTO providers(id, app_type, name, is_current, sort_index, created_at, settings_config) VALUES(?,?,?,?,?,?,?)'
    )
    insert.run(
      'same',
      'claude',
      'Claude API',
      0,
      2,
      2,
      JSON.stringify({
        env: {
          ANTHROPIC_BASE_URL: 'https://claude.synthetic.invalid/',
          ANTHROPIC_AUTH_TOKEN: 'fixture-claude-credential',
          ANTHROPIC_MODEL: 'fixture-claude-model'
        }
      })
    )
    insert.run(
      'same',
      'codex',
      'Codex API',
      1,
      1,
      1,
      JSON.stringify({
        auth: { OPENAI_API_KEY: 'fixture-codex-credential' },
        config:
          'model = "fixture-codex-model"\nmodel_provider = "synthetic-provider"\n[model_providers."synthetic-provider"] # route\nbase_url = "https://codex.synthetic.invalid/v1"\nwire_api = "responses"',
        modelCatalog: {
          models: [
            { id: 'fixture-codex-model', displayName: 'Fixture model', reasoningLevels: ['high'] },
            { model: 'gpt-5.5', displayName: 'Mapped official ID', reasoningLevels: ['high'] }
          ]
        }
      })
    )
    insert.run(
      'other',
      'codex',
      'Other API',
      0,
      2,
      3,
      JSON.stringify({
        auth: { OPENAI_API_KEY: 'other-credential' },
        config:
          'model = "other-model"\nbase_url = "https://another.synthetic.invalid"\nwire_api = "chat"'
      })
    )
    database.close()
    const original = await readFile(path)
    const [claude] = listCcSwitchProviders('claude', path)
    const [codex, other] = listCcSwitchProviders('codex', path)
    expect(claude?.id).not.toEqual(codex?.id)
    expect(codex).toMatchObject({ name: 'Codex API', current: true })
    expect(codex?.models).toContainEqual({
      id: 'fixture-codex-model',
      label: 'Fixture model',
      reasoningLevels: ['high'],
      configured: true
    })
    expect(codex?.models.filter((model) => model.configured)).toEqual([
      { id: 'gpt-5.5', label: 'Mapped official ID', reasoningLevels: ['high'], configured: true },
      {
        id: 'fixture-codex-model',
        label: 'Fixture model',
        reasoningLevels: ['high'],
        configured: true
      }
    ])
    expect(other?.models.filter((model) => model.configured).map((model) => model.id)).toEqual([
      'other-model'
    ])
    expect(other?.cliProtocolNotice).toBe(true)
    expect(JSON.stringify([claude, codex, other])).not.toMatch(/credential|synthetic\.invalid/)
    expect(
      resolveCcSwitchProvider(
        {
          app: 'codex',
          providerId: codex!.id,
          model: 'fixture-codex-model'
        },
        path
      )
    ).toMatchObject({
      key: 'fixture-codex-credential',
      model: 'fixture-codex-model',
      protocol: 'responses',
      baseURL: 'https://codex.synthetic.invalid/v1'
    })
    expect(() =>
      resolveCcSwitchProvider(
        {
          app: 'codex',
          providerId: claude!.id,
          model: 'fixture-codex-model'
        },
        path
      )
    ).toThrow('no longer available')
    expect(
      resolveCcSwitchProvider(
        {
          app: 'codex',
          providerId: codex!.id,
          model: 'other-model'
        },
        path
      )
    ).toMatchObject({
      model: 'other-model',
      key: 'fixture-codex-credential',
      baseURL: 'https://codex.synthetic.invalid/v1'
    })
    expect(await readFile(path)).toEqual(original)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('official logins stay selectable without becoming API credentials and custom Claude models retain their names', async () => {
  const root = await mkdtemp(join(tmpdir(), 'tavro-cc-switch-official-'))
  const path = join(root, 'cc-switch.db')
  try {
    const database = new SyncDatabase(path)
    database.exec(`CREATE TABLE providers (
      id TEXT, app_type TEXT, name TEXT, is_current INTEGER, sort_index INTEGER,
      created_at INTEGER, settings_config TEXT, category TEXT, PRIMARY KEY(id, app_type)
    )`)
    const insert = database.prepare('INSERT INTO providers VALUES(?,?,?,?,?,?,?,?)')
    insert.run('official', 'claude', 'Claude Official', 1, 0, 1, '{"env":{}}', 'official')
    insert.run(
      'official',
      'codex',
      'OpenAI Official',
      0,
      0,
      1,
      '{"auth":{},"config":""}',
      'official'
    )
    insert.run(
      'custom',
      'claude',
      'Custom API',
      0,
      1,
      2,
      JSON.stringify({
        env: {
          ANTHROPIC_BASE_URL: 'https://models.synthetic.invalid',
          ANTHROPIC_AUTH_TOKEN: 'fixture-private-credential',
          ANTHROPIC_MODEL: 'custom-fable',
          ANTHROPIC_DEFAULT_FABLE_MODEL: 'custom-fable',
          ANTHROPIC_DEFAULT_FABLE_MODEL_NAME: 'Custom Fable',
          ANTHROPIC_REASONING_MODEL: 'custom-thinking'
        }
      }),
      null
    )
    insert.run('invalid', 'claude', 'Incomplete API', 0, 2, 3, '{"env":{}}', null)
    database.close()
    const before = await readFile(path)
    for (const app of ['claude', 'codex'] as const) {
      const official = listCcSwitchProviders(app, path).find(
        (provider) => provider.authentication === 'official'
      )!
      expect(official.name).toBe(app === 'claude' ? 'Claude Official' : 'OpenAI Official')
      expect(official.unavailableReason).toBeUndefined()
      expect(official.models.length).toBeGreaterThan(0)
      expect(official.models.some((model) => model.configured)).toBe(false)
      const request = { app, providerId: official.id, model: app === 'claude' ? 'opus' : 'gpt-5.5' }
      const resolved = resolveCcSwitchCliProvider(request, path)
      expect(resolved.authentication).toBe('official')
      expect(resolved).not.toHaveProperty('key')
      expect(resolved).not.toHaveProperty('baseURL')
      expect(() => resolveCcSwitchProvider(request, path)).toThrow('must use their CLI login')
    }
    const providers = listCcSwitchProviders('claude', path)
    expect(providers).toHaveLength(3)
    expect(providers[1]!.models).toContainEqual({
      id: 'custom-fable',
      label: 'Custom Fable',
      reasoningLevels: [],
      configured: true
    })
    expect(providers[1]!.models).toContainEqual({
      id: 'custom-thinking',
      label: 'custom-thinking',
      reasoningLevels: [],
      configured: true
    })
    expect(
      resolveCcSwitchCliProvider(
        { app: 'claude', providerId: providers[1]!.id, model: 'custom-fable' },
        path
      ).claudeModelEnvironment
    ).toEqual({
      ANTHROPIC_MODEL: 'custom-fable',
      ANTHROPIC_DEFAULT_FABLE_MODEL: 'custom-fable',
      ANTHROPIC_REASONING_MODEL: 'custom-thinking'
    })
    expect(providers[2]!.unavailableReason).toContain('HTTPS API address')
    expect(JSON.stringify(providers)).not.toMatch(/fixture-private-credential|synthetic\.invalid/)
    expect(await readFile(path)).toEqual(before)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
