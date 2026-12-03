import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, expect, it } from 'vitest'
import {
  closeTestAgentSessionRecordStores,
  openTestAgentSessionRecordStore
} from './agent-session-record-store-test-harness'
import type { AgentSessionReserveRequest } from '../ownership/agent-session-reservation-admission'
import { structuredAgentSessionCreateIntentFingerprint } from '../../rpc/methods/structured-sessions/creation/structured-agent-session-create-intent'

let directory: string | undefined
afterEach(async () => {
  await closeTestAgentSessionRecordStores()
  if (directory) {
    await rm(directory, { recursive: true, force: true })
  }
})

it('atomically founds and replays an API-bound conversation across a database restart', async () => {
  directory = await mkdtemp(join(tmpdir(), 'tavro-bot-api-route-'))
  const store = await openTestAgentSessionRecordStore(directory)
  const ccSwitch = {
    route: {
      app: 'codex' as const,
      providerId: `ccs-${'a'.repeat(64)}`,
      model: 'custom-model',
      effort: 'high'
    },
    endpointIdentity: 'b'.repeat(64)
  }
  const envelope = {
    sessionId: 'bot-new-chat',
    clientOperationId: '1800000000000-00000000000000000000000000000001',
    expectedRuntimeFence: null,
    payloadFingerprint: ''
  }
  const intent = {
    envelope,
    agent: 'codex',
    worktree: 'id:workspace',
    options: { model: 'custom-model', effort: 'high' },
    ccSwitch
  }
  const fingerprint = structuredAgentSessionCreateIntentFingerprint(intent)
  const request: AgentSessionReserveRequest = {
    sessionId: envelope.sessionId,
    provider: 'codex',
    accountHome: { variable: 'CODEX_HOME', path: join(directory, 'account') },
    location: {
      executionHostId: 'local',
      wslDistro: null,
      workspaceId: 'workspace',
      workspaceKind: 'folder'
    },
    options: intent.options,
    ccSwitch,
    expectedFence: null,
    spawnToken: 'never-spawned',
    claimKeyId: 'test',
    handoffOperationId: null,
    probe: { outcome: 'pid-absent' },
    now: 1800000000000,
    operation: { callerKey: 'bot:test', operationId: envelope.clientOperationId, fingerprint }
  }
  expect(store.founding.prepare(request).record.ccSwitch).toEqual(ccSwitch)
  expect(store.getRecord(envelope.sessionId)).toBeNull()
  await store.founding.commit(request)
  const founded = store.requireWritableRecord(envelope.sessionId)
  expect(founded.modelPicked).toBeUndefined()
  await store.updateRecord(envelope.sessionId, {
    kind: 'pick-option',
    args: {
      sessionId: envelope.sessionId,
      fence: founded.lease.runtimeFence,
      key: 'model',
      value: 'custom-model',
      models: undefined,
      now: request.now + 1
    }
  })
  await closeTestAgentSessionRecordStores()
  const reopened = await openTestAgentSessionRecordStore(directory)
  expect(reopened.requireWritableRecord(envelope.sessionId).modelPicked).toBe(true)
  expect(reopened.getRecord(envelope.sessionId)?.ccSwitch).toEqual(ccSwitch)
  expect(reopened.getRecord(envelope.sessionId)?.options).toEqual(intent.options)
  expect(reopened.founding.prepare(request).disposition).toBe('replayed')
  const other = { ...ccSwitch, route: { ...ccSwitch.route, providerId: `ccs-${'c'.repeat(64)}` } }
  const changedFingerprint = structuredAgentSessionCreateIntentFingerprint({
    ...intent,
    ccSwitch: other
  })
  expect(changedFingerprint).not.toBe(fingerprint)
  expect(() =>
    reopened.founding.prepare({
      ...request,
      ccSwitch: other,
      operation: { ...request.operation, fingerprint: changedFingerprint }
    })
  ).toThrow()
  for (const patch of [
    { provider: 'claude' as const },
    { options: { model: 'wrong-model', effort: 'high' } },
    { location: { ...request.location, executionHostId: 'ssh:remote' as const } }
  ]) {
    expect(() =>
      reopened.founding.prepare({
        ...request,
        ...patch,
        sessionId: 'invalid',
        operation: {
          ...request.operation,
          operationId: '1800000000000-00000000000000000000000000000002'
        }
      })
    ).toThrow('agent_session_api_route_invalid')
    expect(reopened.getRecord('invalid')).toBeNull()
  }
})
