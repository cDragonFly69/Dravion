import { expect, it } from 'vitest'
import { parseCcSwitchSettings } from './cc-switch-settings'

it('parses versioned Claude API addresses without changing the gateway prefix or Codex version', () => {
  for (const [configured, expected] of [
    ['https://provider.invalid/v1', 'https://provider.invalid'],
    ['https://provider.invalid/v1/', 'https://provider.invalid'],
    ['https://provider.invalid/proxy/v1/', 'https://provider.invalid/proxy'],
    ['https://provider.invalid/proxy', 'https://provider.invalid/proxy'],
    ['http://127.0.0.1:1234/v1', 'http://127.0.0.1:1234']
  ]) {
    const input = JSON.stringify({
      env: { ANTHROPIC_BASE_URL: configured, ANTHROPIC_AUTH_TOKEN: 'synthetic-credential' }
    })
    expect(parseCcSwitchSettings('claude', input).configuration().baseURL).toBe(expected)
  }
  const codex = JSON.stringify({
    auth: { OPENAI_API_KEY: 'synthetic-credential' },
    config: 'base_url = "https://provider.invalid/v1"\nwire_api = "responses"'
  })
  expect(parseCcSwitchSettings('codex', codex).configuration().baseURL).toBe(
    'https://provider.invalid/v1'
  )
  for (const address of [
    'https://user:secret@provider.invalid/v1',
    'https://provider.invalid/v1?key=secret',
    'https://provider.invalid/v1/messages',
    'http://provider.invalid/v1'
  ]) {
    const input = JSON.stringify({
      env: { ANTHROPIC_BASE_URL: address, ANTHROPIC_AUTH_TOKEN: 'synthetic-credential' }
    })
    expect(() => parseCcSwitchSettings('claude', input).configuration()).toThrow(
      'HTTPS API address'
    )
  }
})

it('retains the difference between configured, unsupported and unreported model effort', () => {
  const settings = JSON.stringify({
    env: { ANTHROPIC_BASE_URL: 'https://provider.invalid', ANTHROPIC_AUTH_TOKEN: 'synthetic' },
    modelCatalog: {
      models: [
        { id: 'configured-effort', reasoningLevels: ['low', 'high', 'max'] },
        { id: 'unsupported-effort', reasoningLevels: [] },
        { id: 'unknown-effort' }
      ]
    }
  })

  const { models } = parseCcSwitchSettings('claude', settings)
  expect(models.find((model) => model.id === 'configured-effort')).toMatchObject({
    reasoningLevels: ['low', 'high', 'max'],
    reasoningConfigured: true
  })
  expect(models.find((model) => model.id === 'unsupported-effort')).toMatchObject({
    reasoningLevels: [],
    reasoningConfigured: true,
    reasoningUnavailable: true
  })
  expect(models.find((model) => model.id === 'unknown-effort')).not.toHaveProperty(
    'reasoningConfigured'
  )
})
