import { createHash, randomUUID } from 'node:crypto'
import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { parse as parseToml } from 'smol-toml'
import { readNodeFileWithinLimit } from '../../../../shared/file-content/node-bounded-file-reader'
import { assertJsonTextStructureWithinLimits } from '../../../../shared/json-stream/json-text-structure-limit'
import { readRecord } from '../../app-server/codex-item-field-readers'
import {
  MAX_AGENT_STATE_FILE_BYTES,
  MAX_AGENT_STATE_JSON_NESTING_DEPTH,
  MAX_AGENT_STATE_JSON_STRUCTURAL_TOKENS
} from '../../configuration/agent-state-file-reader'
import { codexConfigAssignments, codexLaunchModel } from './codex-structured-launch-args'

export const CODEX_OPENAI_HTTP_PROVIDER = 'dravion_openai_https'

async function optionalText(file: string): Promise<string | null> {
  try {
    return (
      await readNodeFileWithinLimit(file, MAX_AGENT_STATE_FILE_BYTES, { regularFileOnly: true })
    ).buffer.toString('utf8')
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return null
    }
    throw error
  }
}

function modelsFromJson(text: string): {
  catalog: Record<string, unknown>
  models: Record<string, unknown>[]
} {
  assertJsonTextStructureWithinLimits(text, {
    structuralTokens: MAX_AGENT_STATE_JSON_STRUCTURAL_TOKENS,
    nestingDepth: MAX_AGENT_STATE_JSON_NESTING_DEPTH
  })
  const catalog = readRecord(JSON.parse(text))
  if (!Array.isArray(catalog.models)) {
    throw new Error('Codex model catalog must contain models with string slugs.')
  }
  const models = catalog.models.map(readRecord)
  if (models.some((model) => typeof model.slug !== 'string')) {
    throw new Error('Codex model catalog must contain models with string slugs.')
  }
  return { catalog, models }
}

/** CLI dotted assignments replace their target, including whole tables; never merge a replaced provider. */
function configuredValue(
  config: Record<string, unknown>,
  args: readonly string[],
  path: string[]
): unknown {
  let value: unknown = path.reduce<unknown>((row, key) => readRecord(row)[key], config)
  for (const assignment of codexConfigAssignments(args)) {
    const equals = assignment.indexOf('=')
    if (equals === -1) {
      continue
    }
    const keys = assignment.slice(0, equals).trim().split('.')
    if (keys.length > path.length || keys.some((key, index) => key !== path[index])) {
      continue
    }
    const literal = assignment.slice(equals + 1).trim()
    let parsed: unknown
    try {
      parsed = parseToml(`value = ${literal}`).value
    } catch {
      // Codex accepts a non-TOML override as a literal string.
      parsed = literal
    }
    value = path.slice(keys.length).reduce<unknown>((row, key) => readRecord(row)[key], parsed)
  }
  return value
}

export async function prepareCodexRuntimeModelArgs(input: {
  codexHome: string
  model?: string
  args: readonly string[]
  catalogDirectory: string
  metadataHomes: readonly string[]
  preferHttp?: boolean
}): Promise<string[]> {
  const text = await optionalText(join(input.codexHome, 'config.toml'))
  const rootConfig = text === null ? {} : parseToml(text)
  const profile = configuredValue(rootConfig, input.args, ['profile'])
  const config =
    typeof profile === 'string'
      ? {
          ...rootConfig,
          ...readRecord(configuredValue(rootConfig, input.args, ['profiles', profile]))
        }
      : rootConfig
  const defaults: string[] = []
  // Built-in IDs are immutable in Codex; the alias retains OpenAI's auth and endpoint.
  if (input.preferHttp !== false) {
    if (
      configuredValue(config, input.args, ['model_providers', CODEX_OPENAI_HTTP_PROVIDER]) !==
      undefined
    ) {
      throw new Error(
        `The Codex provider ${CODEX_OPENAI_HTTP_PROVIDER} is reserved for Tavro's HTTPS transport.`
      )
    }
    const baseUrl = configuredValue(config, input.args, ['openai_base_url'])
    const fields = [
      'name="OpenAI"',
      'requires_openai_auth=true',
      'wire_api="responses"',
      'supports_websockets=false',
      'supports_standalone_web_search=true',
      'env_http_headers={"OpenAI-Organization"="OPENAI_ORGANIZATION","OpenAI-Project"="OPENAI_PROJECT"}'
    ]
    if (typeof baseUrl === 'string' && baseUrl) {
      fields.push(`base_url=${JSON.stringify(baseUrl)}`)
    }
    defaults.push('-c', `model_providers.${CODEX_OPENAI_HTTP_PROVIDER}={${fields.join(',')}}`)
  }
  const configuredPath = configuredValue(config, input.args, ['model_catalog_json'])
  const model =
    input.model ?? codexLaunchModel(input.args) ?? configuredValue(config, input.args, ['model'])
  if (typeof configuredPath !== 'string' || typeof model !== 'string' || !model) {
    return defaults
  }
  const catalogPath = resolve(input.codexHome, configuredPath)
  const catalogText = await optionalText(catalogPath)
  if (catalogText === null) {
    throw new Error('The configured Codex model catalog does not exist.')
  }
  const { catalog, models } = modelsFromJson(catalogText)
  if (models.some((entry) => entry.slug === model)) {
    return defaults
  }
  for (const home of new Set(input.metadataHomes)) {
    const cached = await optionalText(join(home, 'models_cache.json'))
    if (cached === null) {
      continue
    }
    const metadata = modelsFromJson(cached).models.find((entry) => entry.slug === model)
    if (!metadata) {
      continue
    }
    const contents = JSON.stringify({ ...catalog, models: [...models, metadata] })
    const digest = createHash('sha256').update(contents).digest('hex')
    const destination = join(input.catalogDirectory, `${digest}.json`)
    await mkdir(input.catalogDirectory, { recursive: true })
    const temporary = `${destination}.${randomUUID()}.tmp`
    try {
      await writeFile(temporary, contents, { mode: 0o600, flag: 'wx' })
      await rename(temporary, destination)
    } finally {
      await rm(temporary, { force: true })
    }
    return [...defaults, '-c', `model_catalog_json=${JSON.stringify(destination)}`]
  }
  console.warn('[codex] Selected model has no local metadata; keeping the configured catalog.')
  return defaults
}
