import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import type SyncDatabase from '../../../../../src/main/sqlite/sync-database'
import { createLocalProjectRecord } from '../../../../../src/main/workspaces/catalog/local-project-record'
import { getRepoMainWorktreeId } from '../../../../../src/shared/worktree/id'
import { migrateJournalDomainSchema } from '../../../../../src/main/native-chat/agent-session-journal/database/journal-domain-migrations'
import { loadAgentSessionStoreRows } from '../../../../../src/main/runtime/agent-session/records/agent-session-record-rows'
import { foundAgentSessionRecord } from '../../../../../src/main/runtime/agent-session/records/agent-session-record-founding'
import { bindCcSwitchCliRoute } from '../../../../../src/main/cc-switch/cc-switch-session-route'
import { createOfficialCatalogFileStore } from '../../../../../src/main/cc-switch/cc-switch-official-catalog-file'
import { structuredAgentSessionTabId } from '../../../../../src/shared/agent-session/view/structured-agent-session-projection'
import { createCodeThemeFixture } from '../../2026-11-28-code-themes-conversations/code-theme-fixture.ts'
import { declareModelStatus } from '../../2026-12-02-model-button-t3-usage/packaged/verify-model-status.mts'
import {
  createStructuredAgentSessionOperationId,
  structuredAgentSessionPayloadFingerprint
} from '../../../../../src/shared/agent-session/lifecycle/operations/structured-agent-session-mutation.ts'

export const model = { id: 'gpt-6.1-sol', displayName: 'GPT-6.1-Sol' }
export const accounts = ['personal', 'team'].map((name) => ({
  id: name,
  email: `${name}@example.invalid`
}))

export type PickerTab = { id: string; sessionId: string }
export type Meta = {
  actual: PickerTab
  control: PickerTab
  workspace: string
}

export function prepareEnv(dir: string, candidate: string) {
  const executable = path.join(candidate, 'Contents/MacOS/Tavro')
  const profile = path.join(dir, 'profile')
  const fixtureBundle = path.join(dir, 'Fixture Preparation.app')
  mkdirSync(path.join(fixtureBundle, 'Contents/MacOS'), { recursive: true })
  symlinkSync(executable, path.join(fixtureBundle, 'Contents/MacOS/Dravion'))
  symlinkSync(
    path.join(candidate, 'Contents/Resources'),
    path.join(fixtureBundle, 'Contents/Resources')
  )
  const fixture = createCodeThemeFixture(process.cwd(), fixtureBundle, dir)
  declareModelStatus(dir, model)
  const oldFile = path.join(profile, 'orca-data.json')
  const state = JSON.parse(readFileSync(oldFile, 'utf8'))
  state.settings.theme = 'light'
  state.settings.codexManagedAccounts = accounts.map(({ id, email }) => {
    const home = path.join(profile, 'codex-accounts', id, 'home')
    mkdirSync(home, { recursive: true })
    writeFileSync(path.join(home, '.tavro-managed-home'), `${id}\n`, { mode: 0o600 })
    writeFileSync(path.join(home, 'config.toml'), 'model = "gpt-6.1-sol"\n')
    const now = Date.now()
    return {
      id,
      email,
      managedHomePath: home,
      managedHomeRuntime: 'host',
      createdAt: now,
      updatedAt: now,
      lastAuthenticatedAt: now
    }
  })
  for (const [agent, entries] of Object.entries(state.settings.agentDefaultEnv)) {
    state.settings.agentDefaultEnv[agent] = Object.fromEntries(
      Object.entries(entries as Record<string, string>).map(([key, value]) => [
        key.replace(/^ORCA_/, 'TAVRO_'),
        value
      ])
    )
    const command = path.join(dir, 'bin', agent)
    writeFileSync(command, readFileSync(command, 'utf8').replaceAll('ORCA_', 'TAVRO_'), {
      mode: 0o700
    })
  }
  writeFileSync(path.join(profile, 'tavro-data.json'), JSON.stringify(state))
  unlinkSync(oldFile)
  return {
    ...fixture.env,
    TAVRO_USER_DATA_PATH: profile,
    TAVRO_AGENT_CACHE_DIR: path.join(profile, 'agent-cache'),
    TAVRO_BACKGROUND_LAUNCH: '1',
    TAVRO_E2E_HEADLESS: '1',
    HTTP_PROXY: 'http://127.0.0.1:9',
    HTTPS_PROXY: 'http://127.0.0.1:9',
    NO_PROXY: 'localhost,127.0.0.1,::1',
    NODE_USE_ENV_PROXY: '1',
    NODE_ENV: 'development'
  }
}

export async function seedLegacy(dir: string, steps: string[], evidence: Record<string, unknown>) {
  const profile = path.join(dir, 'profile')
  const metadata = path.join(dir, 'subscription-proof.json')
  const stateFile = path.join(profile, 'tavro-data.json')
  const state = JSON.parse(readFileSync(stateFile, 'utf8'))
  const project = path.join(dir, 'picker-fixture-project')
  mkdirSync(project, { recursive: true })
  writeFileSync(path.join(project, 'README.md'), '# Subscription selection fixture\n')
  const repo = createLocalProjectRecord({
    path: project,
    kind: 'folder',
    displayName: 'picker-fixture-project'
  })
  state.repos = [repo]
  writeFileSync(stateFile, JSON.stringify(state))
  const workspace = getRepoMainWorktreeId(repo)
  const now = Date.now()
  await createOfficialCatalogFileStore(path.join(profile, 'official-model-catalogs')).write(
    'openai',
    {
      models: [
        {
          id: model.id,
          label: model.displayName,
          reasoningLevels: ['minimal', 'low', 'medium', 'high', 'max'],
          catalogSource: {
            kind: 'official-public',
            url: 'https://example.invalid/synthetic-catalog',
            fetchedAt: now
          }
        }
      ],
      documents: [],
      error: null,
      nextCheckAt: now + 24 * 60 * 60_000
    }
  )
  const personal = accounts[0].id
  const ccSwitch = bindCcSwitchCliRoute(
    { app: 'codex', providerId: `account:${personal}`, model: model.id },
    path.join(profile, 'home/.cc-switch/cc-switch.db')
  )
  const { default: Database } = createRequire(import.meta.url)(
    '../../../../../src/main/sqlite/sync-database.ts'
  ) as { default: typeof SyncDatabase }
  const db = new Database(path.join(profile, 'agent-session-domain.db'))
  try {
    migrateJournalDomainSchema(db)
    const tabs = ['Explicitly selected subscription model', 'Subscription source only'].map(
      (title, position) => {
        const sessionId = randomUUID()
        const tab = { id: structuredAgentSessionTabId(sessionId), sessionId }
        const record = foundAgentSessionRecord(
          {
            sessionId,
            provider: 'codex',
            location: {
              executionHostId: 'local',
              wslDistro: null,
              workspaceId: workspace,
              workspaceKind: 'folder'
            },
            accountHome: {
              variable: 'CODEX_HOME',
              path: path.join(profile, 'codex-accounts', personal, 'home')
            },
            options: { model: model.id },
            conversationName: title,
            ccSwitch
          },
          { claimKeyId: 'synthetic-account', now }
        )
        db.prepare('INSERT INTO agent_session_records(session_id,record_json) VALUES(?,?)').run(
          sessionId,
          JSON.stringify(record)
        )
        db.prepare('INSERT INTO agent_session_tabs(tab_id,session_id,position) VALUES(?,?,?)').run(
          tab.id,
          sessionId,
          position
        )
        return tab
      }
    )
    const [actual, control] = tabs
    const operationId = createStructuredAgentSessionOperationId(randomUUID, now)
    const fingerprint = structuredAgentSessionPayloadFingerprint({
      method: 'agentSession.setOption',
      sessionId: actual.sessionId,
      fields: { key: 'model', value: model.id }
    })
    const operation = {
      callerKey: 'desktop',
      operationId,
      operationTimestamp: now,
      recordedAt: now,
      expiresAt: now + 24 * 60 * 60_000,
      fingerprint,
      outcome: { status: 'succeeded', sessionId: actual.sessionId }
    }
    db.prepare('INSERT INTO agent_session_operations(operation_key,row_json) VALUES(?,?)').run(
      `desktop\0${operationId}`,
      JSON.stringify(operation)
    )
    db.prepare('INSERT INTO agent_session_store_meta(key,value) VALUES(?,?)').run(
      'session_tabs_recorded',
      '1'
    )
    const previous = loadAgentSessionStoreRows(db)
    assert.equal(previous.operations.size, 1)
    assert.equal(previous.records.size, 2)
    assert.equal(previous.records.get(actual.sessionId)?.modelPicked, undefined)
    assert.equal(previous.records.get(control.sessionId)?.modelPicked, undefined)
    assert.deepEqual(previous.sessionTabs?.sessionIds(), [actual.sessionId, control.sessionId])
    const meta: Meta = { actual, control, workspace }
    writeFileSync(metadata, JSON.stringify(meta), { mode: 0o600, flag: 'wx' })
    steps.push(
      'Created two synthetic legacy records for the same model and account. Only the first has a successful setOption model receipt. The production reader accepted both records without modelPicked before app startup.'
    )
    evidence.simulatedHistory = {
      records: 2,
      successfulSyntheticModelReceipts: 1,
      selectedModel: model.id,
      account: accounts[0].email
    }
  } finally {
    db.close()
  }
}
