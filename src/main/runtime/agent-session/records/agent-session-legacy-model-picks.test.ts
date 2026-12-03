import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { computeAgentSessionPayloadFingerprint } from '../../../../shared/agent-session/lifecycle/operations/agent-session-mutation-envelope'
import { structuredAgentSessionCreateFingerprint } from '../../../../shared/agent-session/lifecycle/operations/structured-agent-session-mutation'
import { foundAgentSessionRecord } from './agent-session-record-founding'
import {
  closeTestAgentSessionRecordStores,
  openTestAgentSessionRecordStore
} from './agent-session-record-store-test-harness'
import {
  seedTestAgentSessionRecordStore,
  withTestAgentSessionDatabase
} from './agent-session-record-store-persistence.test-fixture'
import { applySessionCcSwitchRoute } from '../../../cc-switch/cc-switch-session-policy'

it('recovers only the saved model whose successfully settled operation matches the old chat', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'tavro-legacy-model-picks-'))
  const now = 1_800_000_000_000
  const model = 'gpt-6.1-sol'
  const route = { app: 'codex' as const, providerId: 'account:personal', model }
  const binding = { route, source: 'official' as const, endpointIdentity: 'a'.repeat(64) }
  const ids = [
    'direct-model-pick',
    'routed-create-pick',
    'source-only-chat',
    'failed-model-pick',
    'other-model-pick'
  ]
  const records = ids.map((sessionId) =>
    foundAgentSessionRecord(
      {
        sessionId,
        provider: 'codex',
        location: {
          executionHostId: 'local',
          wslDistro: null,
          workspaceId: 'workspace',
          workspaceKind: 'folder'
        },
        accountHome: { variable: 'CODEX_HOME', path: join(directory, 'home') },
        options: { model },
        ccSwitch: binding
      },
      { claimKeyId: 'fixture', now }
    )
  )
  try {
    await seedTestAgentSessionRecordStore(directory, { records })
    await withTestAgentSessionDatabase(directory, (db) => {
      for (const [index, sessionId] of ids.entries()) {
        if (index === 2) {
          continue
        }
        const fingerprint =
          index === 1
            ? structuredAgentSessionCreateFingerprint({
                sessionId,
                agent: 'codex',
                worktree: 'id:workspace',
                optionsMode: 'replace-model-selection',
                ccSwitchRoute: route,
                options: { model }
              })
            : computeAgentSessionPayloadFingerprint({
                method: 'agentSession.setOption',
                sessionId,
                fields: { key: 'model', value: index === 4 ? 'another-model' : model }
              })
        const operationId = `${now}-${String(index + 1).padStart(32, '0')}`
        const row = {
          callerKey: 'desktop',
          operationId,
          operationTimestamp: now,
          recordedAt: now,
          expiresAt: now + 60000,
          fingerprint,
          outcome:
            index === 3
              ? { status: 'failed', code: 'agent_session_option_refused' }
              : { status: 'succeeded', sessionId }
        }
        db.prepare('INSERT INTO agent_session_operations(operation_key,row_json) VALUES(?,?)').run(
          `desktop\u0000${operationId}`,
          JSON.stringify(row)
        )
      }
    })
    const store = await openTestAgentSessionRecordStore(directory)
    expect(ids.map((id) => Boolean(store.requireWritableRecord(id).modelPicked))).toEqual([
      true,
      true,
      false,
      false,
      false
    ])
    const picked = store.requireWritableRecord(ids[0])
    const other = { ...binding, route: { ...route, providerId: 'account:team' } }
    expect(applySessionCcSwitchRoute(picked, other, now).modelPicked).toBe(true)
    expect(
      applySessionCcSwitchRoute(
        picked,
        { ...other, route: { ...other.route, model: 'another-model' } },
        now
      ).modelPicked
    ).toBeUndefined()
    await closeTestAgentSessionRecordStores()
    const reopened = await openTestAgentSessionRecordStore(directory)
    expect(ids.map((id) => Boolean(reopened.requireWritableRecord(id).modelPicked))).toEqual([
      true,
      true,
      false,
      false,
      false
    ])
  } finally {
    await closeTestAgentSessionRecordStores()
    await rm(directory, { recursive: true, force: true })
  }
})
