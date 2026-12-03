import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import SyncDatabase from '../../sqlite/sync-database'
import { AgentModelCatalogStore } from './agent-model-catalog-store'
import { createAgentModelCatalogFilePersistence } from './agent-model-catalog-persistence'
import type { AgentModelCatalogSuccess } from './agent-model-catalog-entry'
import { createAgentModelCatalogService } from './agent-model-catalog-service'
import { agentModelCatalogFingerprint } from './agent-model-catalog-fingerprint'
import type { AgentModelCatalogProbe } from './agent-model-catalog-store'
import { agentSessionRecordFixture } from '../testing/agent-session-record-test-fixture'
import { agentSessionConversationView } from '../../../shared/agent-session/lifecycle/leases/agent-session-conversation-view'

const DAY = 24 * 60 * 60 * 1000
const INITIAL_TIME = 1_000_000
const FULL: AgentModelCatalogSuccess = {
  origin: 'probe',
  models: [
    { id: 'gemini-pro', label: 'Gemini Pro', efforts: [], isDefault: true },
    { id: 'claude-sonnet', label: 'Claude Sonnet', efforts: [], isDefault: false },
    { id: 'gpt-oss', label: 'GPT OSS', efforts: [], isDefault: false }
  ]
}
const SHORT: AgentModelCatalogSuccess = { origin: 'probe', models: FULL.models.slice(0, 1) }
const roots: string[] = []

afterEach(() => {
  for (const directory of roots.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

async function catalog() {
  const directory = mkdtempSync(join(tmpdir(), 'tavro-model-catalog-'))
  roots.push(directory)
  const clock = { now: INITIAL_TIME }
  const reopen = async () => {
    const store = new AgentModelCatalogStore({ now: () => clock.now })
    await store.attachPersistence(createAgentModelCatalogFilePersistence(directory))
    return store
  }
  const store = await reopen()
  store.observeInputs('account', 'official-cli-v1')
  return { directory, clock, store, reopen }
}

it('restores the full directory after a short response and checks again after 24 hours', async () => {
  const { clock, store, reopen } = await catalog()
  store.recordSuccess('account', 'antigravity', FULL, 'discovery')
  clock.now += 1000
  store.recordSuccess('account', 'antigravity', SHORT, 'discovery')
  await store.flushPersistence()

  const restored = await reopen()
  restored.observeInputs('account', 'official-cli-v1')
  const entry = restored.get('account')!
  expect(entry.models.map(({ id }) => id)).toEqual(['gemini-pro', 'claude-sonnet', 'gpt-oss'])
  expect(restored.verified(entry)).toBe(false)
  expect(restored.shouldRefresh('account')).toBe(false)
  clock.now = INITIAL_TIME + 1000 + DAY - 1
  expect(restored.shouldRefresh('account')).toBe(false)
  clock.now += 1
  expect(restored.shouldRefresh('account')).toBe(true)

  await restored.refresh('account', 'antigravity', async () => {
    throw new Error('official directory unreachable')
  })
  await restored.flushPersistence()
  expect(restored.get('account')!.models.map(({ id }) => id)).toEqual([
    'gemini-pro',
    'claude-sonnet',
    'gpt-oss'
  ])
  expect((await reopen()).get('account')!.models.map(({ id }) => id)).toEqual([
    'gemini-pro',
    'claude-sonnet',
    'gpt-oss'
  ])
  restored.relistScope('account')
  expect(restored.shouldRefresh('account')).toBe(true)
})

it('identical official content renews memory without updating its SQLite row on later saves', async () => {
  const { directory, clock, store, reopen } = await catalog()
  store.recordSuccess('account', 'antigravity', FULL, 'discovery')
  store.observeInputs('sibling', 'other-cli')
  store.recordSuccess('sibling', 'antigravity', SHORT, 'discovery')
  await store.flushPersistence()
  const db = new SyncDatabase(join(directory, 'agent-model-catalog.db'))
  try {
    db.exec(`CREATE TABLE directory_writes (key TEXT NOT NULL);
      CREATE TRIGGER record_directory_update AFTER UPDATE ON rows
      BEGIN INSERT INTO directory_writes (key) VALUES (NEW.key); END;`)
    const before = db
      .prepare('SELECT seq, value FROM rows WHERE key = ?')
      .get('antigravity\u0000account')
    const restored = await reopen()
    restored.observeInputs('account', 'official-cli-v1')
    clock.now += DAY
    await restored.refresh('account', 'antigravity', async () => FULL)
    expect(restored.shouldRefresh('account')).toBe(false)
    expect(restored.verified(restored.get('account')!)).toBe(true)
    await restored.flushPersistence()
    const checked = await reopen()
    checked.observeInputs('account', 'official-cli-v1')
    expect(checked.shouldRefresh('account')).toBe(false)
    restored.recordSuccess('sibling', 'antigravity', FULL, 'discovery')
    restored.observeInputs('a-new-account', 'official-cli-v1')
    restored.recordSuccess('a-new-account', 'antigravity', SHORT, 'discovery')
    restored.get('account')
    await restored.flushPersistence()
    expect(
      db.prepare('SELECT seq, value FROM rows WHERE key = ?').get('antigravity\u0000account')
    ).toEqual(before)
    expect(
      db
        .prepare('SELECT COUNT(*) AS writes FROM directory_writes WHERE key = ?')
        .get('antigravity\u0000account')
    ).toEqual({ writes: 0 })
    expect(
      db
        .prepare('SELECT COUNT(*) AS writes FROM directory_writes WHERE key = ?')
        .get('antigravity\u0000sibling')
    ).toEqual({ writes: 1 })
    expect(
      db
        .prepare('SELECT COUNT(*) AS writes FROM directory_writes WHERE key = ?')
        .get('antigravity\u0000account\u0000check')
    ).toEqual({ writes: 1 })
  } finally {
    db.close()
  }
})

it('a cold saved read restores only its local account without running discovery or trusting cached authorization', async () => {
  const { store, reopen } = await catalog()
  const accountHome = { variable: 'GEMINI_HOME', path: '/official-account-a' }
  const fingerprint = agentModelCatalogFingerprint({
    agent: 'antigravity',
    accountHome,
    wslDistro: null
  })
  store.observeInputs(fingerprint, 'official-cli-v1')
  store.recordSuccess(fingerprint, 'antigravity', FULL, 'discovery')
  await store.flushPersistence()
  const restored = await reopen()
  const home = { current: accountHome }
  const remote = agentSessionRecordFixture({
    sessionId: 'remote',
    provider: 'antigravity',
    accountHome,
    location: {
      executionHostId: 'ssh:remote-host',
      workspaceId: 'folder',
      workspaceKind: 'folder',
      wslDistro: null
    }
  })
  const activity: { lookups: unknown[]; runs: number } = { lookups: [], runs: 0 }
  const probe: AgentModelCatalogProbe = Object.assign(
    async (): Promise<AgentModelCatalogSuccess> => {
      activity.runs += 1
      return FULL
    },
    {
      resolve: async (_home: unknown, _workspace: string, lookup: unknown) => {
        activity.lookups.push(lookup)
        return {
          identity: 'official-cli',
          inputStamp: 'official-cli-v1',
          run: async (): Promise<AgentModelCatalogSuccess> => {
            activity.runs += 1
            return FULL
          }
        }
      }
    }
  )
  const service = createAgentModelCatalogService({
    store: restored,
    resolveAccountHome: async () => home.current,
    getConversation: (id) => (id === 'remote' ? agentSessionConversationView(remote) : undefined),
    getRecord: (id) => (id === 'remote' ? remote : undefined),
    drivesRecord: (record) => record.location.executionHostId === 'local',
    probes: { antigravity: probe }
  })
  try {
    const read = await service.read({ agent: 'antigravity', savedOnly: true })
    expect(read.origin).not.toBe('unknown')
    expect(read.origin !== 'unknown' && read.models.map(({ id }) => id)).toEqual([
      'gemini-pro',
      'claude-sonnet',
      'gpt-oss'
    ])
    expect(read.origin !== 'unknown' && read.models.some(({ isDefault }) => isDefault)).toBe(false)
    expect(
      await service.read({ agent: 'antigravity', savedOnly: true, verifiedOnly: true })
    ).toEqual({ origin: 'unknown' })
    expect(
      await service.read({ agent: 'antigravity', sessionId: 'remote', savedOnly: true })
    ).toEqual({ origin: 'unknown' })
    home.current = { variable: 'GEMINI_HOME', path: '/official-account-b' }
    restored.expireAgent('antigravity')
    expect(await service.read({ agent: 'antigravity', savedOnly: true })).toEqual({
      origin: 'unknown'
    })
    expect(activity).toEqual({ lookups: ['saved', 'saved'], runs: 0 })
    await restored.flushPersistence()
  } finally {
    await service.stop()
  }
})

it('account changes persist invalidation and reject the previous account’s in-flight directory', async () => {
  const { store, reopen } = await catalog()
  store.recordSuccess('account', 'antigravity', FULL, 'discovery')
  store.observeInputs('other-home', 'official-cli-v1')
  store.recordSuccess('other-home', 'antigravity', FULL, 'discovery')
  await store.flushPersistence()
  const previous = Promise.withResolvers<AgentModelCatalogSuccess>()
  const listing = store.refresh('account', 'antigravity', () => previous.promise)
  store.forgetSeenRows(['account'])
  await store.flushPersistence()
  previous.resolve(FULL)
  await listing
  await store.flushPersistence()

  const restored = await reopen()
  restored.observeInputs('account', 'official-cli-v1')
  restored.observeInputs('other-home', 'official-cli-v1')
  expect(restored.shouldRefresh('account')).toBe(true)
  expect(restored.get('account')!.seen).toBeUndefined()
  expect(restored.verified(restored.get('account')!)).toBe(false)
  expect(restored.shouldRefresh('other-home')).toBe(false)
  await restored.refresh('account', 'antigravity', async () => SHORT)
  await restored.flushPersistence()
  const again = await reopen()
  expect(again.get('account')!.models.map(({ id }) => id)).toEqual(['gemini-pro'])
  expect(again.get('other-home')!.models.map(({ id }) => id)).toEqual([
    'gemini-pro',
    'claude-sonnet',
    'gpt-oss'
  ])
})

it('a changed launch stamp remains due across restart until its official listing succeeds', async () => {
  const { store, reopen } = await catalog()
  store.recordSuccess('account', 'antigravity', FULL, 'discovery')
  await store.flushPersistence()
  const restored = await reopen()
  restored.observeInputs('account', 'official-cli-v2')
  await restored.flushPersistence()
  const again = await reopen()
  again.observeInputs('account', 'official-cli-v2')
  expect(again.shouldRefresh('account')).toBe(true)
  expect(again.verified(again.get('account')!)).toBe(false)
  await again.refresh('account', 'antigravity', async () => SHORT)
  expect(again.get('account')!.models.map(({ id }) => id)).toEqual(['gemini-pro'])
  await again.flushPersistence()
})
