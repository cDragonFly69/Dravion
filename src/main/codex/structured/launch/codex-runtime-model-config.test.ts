import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, test } from 'vitest'
import { prepareCodexRuntimeModelArgs } from './codex-runtime-model-config'

const homes: string[] = []
afterEach(async () => {
  await Promise.all(homes.splice(0).map((home) => rm(home, { recursive: true, force: true })))
})

async function setup() {
  const home = await mkdtemp(join(tmpdir(), 'codex-runtime-metadata-'))
  homes.push(home)
  const config = 'model = "selected"\nmodel_catalog_json = "catalog.json"\n'
  await writeFile(join(home, 'config.toml'), config)
  await writeFile(
    join(home, 'catalog.json'),
    JSON.stringify({ models: [{ slug: 'other', context_window: 123 }] })
  )
  await writeFile(
    join(home, 'models_cache.json'),
    JSON.stringify({
      models: [{ slug: 'selected', context_window: 500000, tool_mode: 'code_mode_only' }]
    })
  )
  return {
    home,
    config,
    input: {
      codexHome: home,
      metadataHomes: [home],
      catalogDirectory: join(home, 'generated'),
      args: []
    }
  }
}

test('supplements only the missing selected model without rewriting its catalog, configuration or selection', async () => {
  const { home, config, input } = await setup()
  const args = await prepareCodexRuntimeModelArgs(input)
  expect(args[1]).toBe(
    'model_providers.dravion_openai_https={name="OpenAI",requires_openai_auth=true,wire_api="responses",supports_websockets=false,supports_standalone_web_search=true,env_http_headers={"OpenAI-Organization"="OPENAI_ORGANIZATION","OpenAI-Project"="OPENAI_PROJECT"}}'
  )
  const generated: string = JSON.parse(args[3]!.slice('model_catalog_json='.length))
  expect(JSON.parse(await readFile(generated, 'utf8'))).toEqual({
    models: [
      { slug: 'other', context_window: 123 },
      { slug: 'selected', context_window: 500000, tool_mode: 'code_mode_only' }
    ]
  })
  expect(await readFile(join(home, 'config.toml'), 'utf8')).toBe(config)
  expect(JSON.parse(await readFile(join(home, 'catalog.json'), 'utf8'))).toEqual({
    models: [{ slug: 'other', context_window: 123 }]
  })
  expect(args.some((arg) => arg.startsWith('model=') || arg.startsWith('model_provider='))).toBe(
    false
  )
})

test('preserves explicit transport opt-out and selected metadata', async () => {
  const { home, config, input } = await setup()
  await writeFile(
    join(home, 'config.toml'),
    `${config}[model_providers.openai]\nsupports_websockets = true\n`
  )
  expect(
    await prepareCodexRuntimeModelArgs({ ...input, preferHttp: false, model: 'other' })
  ).toEqual([])
  expect(
    await prepareCodexRuntimeModelArgs({
      ...input,
      preferHttp: false,
      model: 'other',
      args: ['--config=model_providers={openai={supports_websockets=false}}']
    })
  ).toEqual([])
})

test('does not substitute metadata for an unknown alias or accept malformed catalogs', async () => {
  const { home, input } = await setup()
  expect(
    await prepareCodexRuntimeModelArgs({ ...input, preferHttp: false, model: 'my-model-alias' })
  ).toEqual([])
  await writeFile(join(home, 'catalog.json'), '{"models":[{}]}')
  await expect(prepareCodexRuntimeModelArgs(input)).rejects.toThrow('string slugs')
})

test('selects metadata using profile, CLI model and explicit launch precedence', async () => {
  const { home, input } = await setup()
  await writeFile(
    join(home, 'config.toml'),
    'profile="work"\nmodel="other"\n[profiles.work]\nmodel="selected"\nmodel_catalog_json="catalog.json"\n'
  )
  expect(await prepareCodexRuntimeModelArgs({ ...input, preferHttp: false })).toHaveLength(2)
  expect(
    await prepareCodexRuntimeModelArgs({ ...input, preferHttp: false, args: ['--model=other'] })
  ).toEqual([])
  expect(
    await prepareCodexRuntimeModelArgs({
      ...input,
      preferHttp: false,
      args: ['-mother'],
      model: 'selected'
    })
  ).toHaveLength(2)
})
