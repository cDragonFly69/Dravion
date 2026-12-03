import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type {
  CcSwitchApp,
  CcSwitchProvider,
  CcSwitchRoute
} from '../../shared/cc-switch/cc-switch-types'
import { isCcSwitchApp, isCcSwitchRoute } from '../../shared/cc-switch/cc-switch-types'
import SyncDatabase from '../sqlite/sync-database'
import type { SqliteRow } from '../sqlite/sqlite-statement'
import { parseCcSwitchSettings, type CcSwitchProtocol } from './cc-switch-settings'
import { subscriptionAccountId } from '../../shared/cc-switch/cc-switch-subscriptions'

const MAX_PROVIDERS = 512
const MAX_SETTINGS_BYTES = 2 * 1024 * 1024
const SQLITE_READ_TIMEOUT_MS = 200

export type ResolvedCcSwitchProvider = {
  authentication: 'api'
  app: CcSwitchApp
  providerId: string
  name: string
  baseURL: string
  model: string
  protocol: CcSwitchProtocol
  key: string
  bearer: boolean
  identity: string
  endpointIdentity: string
  reasoningLevels: string[]
  claudeModelEnvironment?: Record<string, string>
}

export type ResolvedCcSwitchOfficialProvider = Pick<
  ResolvedCcSwitchProvider,
  | 'app'
  | 'providerId'
  | 'name'
  | 'model'
  | 'identity'
  | 'endpointIdentity'
  | 'reasoningLevels'
  | 'claudeModelEnvironment'
> & { authentication: 'official' }

export type ResolvedCcSwitchCliProvider =
  | ResolvedCcSwitchProvider
  | ResolvedCcSwitchOfficialProvider

function hash(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}

function routeId(app: CcSwitchApp, id: string): string {
  return `ccs-${hash(JSON.stringify([app, id]))}`
}

function databasePath(): string {
  return join(homedir(), '.cc-switch', 'cc-switch.db')
}

function readDatabase<T>(path: string, read: (db: SyncDatabase) => T): T {
  if (!existsSync(path)) {
    throw new Error('CC Switch configuration was not found on this computer.')
  }
  let db: SyncDatabase | undefined
  try {
    db = new SyncDatabase(path, {
      readonly: true,
      fileMustExist: true,
      timeout: SQLITE_READ_TIMEOUT_MS
    })
    return read(db)
  } catch (error) {
    if (error instanceof CcSwitchSelectionError) {
      throw error
    }
    throw new Error(
      'CC Switch configuration could not be read. Check that the database is available.'
    )
  } finally {
    db?.close()
  }
}

class CcSwitchSelectionError extends Error {}

function exposesKey(text: string, key: string): boolean {
  return text === key || (key.length >= 12 && text.includes(key))
}

function providerName(value: SqliteRow['name'], key?: string): string {
  const name = typeof value === 'string' ? value.trim() : ''
  if (!name || name.length > 256 || /\p{Cc}/u.test(name) || (key && exposesKey(name, key))) {
    return 'CC Switch provider'
  }
  return name
}

function providerProjection(app: CcSwitchApp, row: SqliteRow): CcSwitchProvider {
  if (typeof row.id !== 'string' || !row.id || row.id.length > 512) {
    throw new CcSwitchSelectionError('CC Switch contains an invalid provider ID.')
  }
  const safe: CcSwitchProvider = {
    id: routeId(app, row.id),
    name: providerName(row.name),
    current: row.is_current === 1,
    models: []
  }
  try {
    if (typeof row.settings_config !== 'string') {
      throw new Error('This provider’s configuration is missing or too large.')
    }
    const parsed = parseCcSwitchSettings(app, row.settings_config, row.category)
    if (parsed.authentication === 'official') {
      return { ...safe, authentication: 'official', models: parsed.models }
    }
    const configured = parsed.configuration()
    safe.authentication = 'api'
    safe.name = providerName(row.name, configured.key)
    safe.models = parsed.models.filter(
      ({ id, label }) => !exposesKey(id, configured.key) && !exposesKey(label, configured.key)
    )
    if (configured.protocol === 'chat-completions') {
      safe.cliProtocolNotice = true
    }
    return safe
  } catch (error) {
    return {
      ...safe,
      unavailableReason:
        error instanceof Error ? error.message : 'Provider configuration is unavailable.'
    }
  }
}

export function listCcSwitchProviders(app: CcSwitchApp, path = databasePath()): CcSwitchProvider[] {
  if (!isCcSwitchApp(app)) {
    throw new Error('Unknown CC Switch client.')
  }
  return readDatabase(path, (db) => {
    const output: CcSwitchProvider[] = []
    const rows = db
      .prepare(`
      SELECT id, name, is_current, category,
             CASE WHEN length(CAST(settings_config AS BLOB)) <= ? THEN settings_config END AS settings_config
      FROM providers
      WHERE app_type = ?
      ORDER BY is_current DESC, sort_index, created_at, id
      LIMIT ?
    `)
      .iterate(MAX_SETTINGS_BYTES, app, MAX_PROVIDERS + 1)
    for (const row of rows) {
      if (output.length === MAX_PROVIDERS) {
        throw new CcSwitchSelectionError(
          'The number of CC Switch providers exceeds the read limit.'
        )
      }
      output.push(providerProjection(app, row))
    }
    return output
  })
}

/** Credentials stay on the execution host, including when another host service consumes this reader. */
export function resolveCcSwitchProvider(
  request: Pick<CcSwitchRoute, 'app' | 'providerId' | 'model'>,
  path = databasePath()
): ResolvedCcSwitchProvider {
  const provider = resolveCcSwitchCliProvider(request, path)
  if (provider.authentication !== 'api') {
    throw new Error('Official subscriptions must use their CLI login, not an API key.')
  }
  return provider
}

export function resolveCcSwitchCliProvider(
  request: Pick<CcSwitchRoute, 'app' | 'providerId' | 'model'>,
  path = databasePath()
): ResolvedCcSwitchCliProvider {
  if (!isCcSwitchRoute(request)) {
    throw new Error('Invalid CC Switch provider or model selection.')
  }
  const { app, providerId, model } = request
  if (subscriptionAccountId(providerId) !== undefined) {
    return {
      app,
      providerId,
      model,
      authentication: 'official',
      name: 'Subscription',
      identity: hash(JSON.stringify([app, providerId, model])),
      endpointIdentity: hash(JSON.stringify([app, providerId, 'official'])),
      reasoningLevels: []
    }
  }
  return readDatabase(path, (db) => {
    const identities = db
      .prepare('SELECT id FROM providers WHERE app_type = ? LIMIT ?')
      .all(app, MAX_PROVIDERS + 1)
    if (identities.length > MAX_PROVIDERS) {
      throw new CcSwitchSelectionError('The number of CC Switch providers exceeds the read limit.')
    }
    const id = identities.find(
      ({ id }) => typeof id === 'string' && routeId(app, id) === providerId
    )?.id
    if (typeof id !== 'string') {
      throw new CcSwitchSelectionError('The selected CC Switch provider is no longer available.')
    }
    const row = db
      .prepare(`
      SELECT name, category, CASE WHEN length(CAST(settings_config AS BLOB)) <= ? THEN settings_config END AS settings_config
      FROM providers WHERE app_type = ? AND id = ?
    `)
      .get(MAX_SETTINGS_BYTES, app, id)
    if (typeof row?.settings_config !== 'string') {
      throw new CcSwitchSelectionError(
        'The selected provider’s configuration is missing or too large.'
      )
    }
    try {
      const parsed = parseCcSwitchSettings(app, row.settings_config, row.category)
      const configuredModel = parsed.models.find((entry) => entry.id === model)
      const common = {
        app,
        providerId,
        model,
        identity: hash(JSON.stringify([app, providerId, row.settings_config, model])),
        reasoningLevels: configuredModel?.reasoningLevels ?? [],
        ...(parsed.claudeModelEnvironment
          ? { claudeModelEnvironment: parsed.claudeModelEnvironment }
          : {})
      }
      if (parsed.authentication === 'official') {
        return {
          ...common,
          authentication: 'official',
          name: providerName(row.name),
          endpointIdentity: hash(JSON.stringify([app, providerId, 'official']))
        }
      }
      const configuration = parsed.configuration()
      if (exposesKey(model, configuration.key)) {
        throw new Error('The selected model is absent from this provider’s configuration.')
      }
      return {
        ...common,
        authentication: 'api',
        name: providerName(row.name, configuration.key),
        ...configuration,
        endpointIdentity: hash(
          JSON.stringify([app, providerId, configuration.baseURL, configuration.protocol])
        )
      }
    } catch (error) {
      throw new CcSwitchSelectionError(
        error instanceof Error ? error.message : 'Provider configuration is unavailable.'
      )
    }
  })
}
