const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const load = (path) => require(join(process.cwd(), 'src', path))
const { buildDaily: claudeDaily, buildSummary: claudeSummary } = load(
  'main/claude-usage/claude-usage-report-aggregation.ts'
)
const { buildDaily: codexDaily, buildSummary: codexSummary } = load(
  'main/codex-usage/codex-usage-rollup-projections.ts'
)
const { buildOpenCodeUsageDailyPoints: openDaily } = load('main/opencode-usage/snapshot-rollups.ts')
const { parseOpenCodeUsageDatabase, scanOpenCodeUsageDatabases } = load(
  'main/opencode-usage/scanner.ts'
)
const { writeOpenCodeUsageDatabase } = load('main/opencode-usage/opencode-usage-sqlite-fixture.ts')
const { parseOpenCodeUsageRow } = load('main/opencode-usage/opencode-usage-row-parsing.ts')
const { DatabaseSync } = require('node:sqlite')
const { createUsageService } = load('main/backend/usage-service.ts')
const { createUsageProviderApi } = load('preload/usage/usage-provider-api.ts')
const { serializeClaudeUsageReport } = load('main/claude-usage/persisted-usage-report.ts')

const start = '2026-12-01'
const next = '2026-12-02'
const row = {
  day: start,
  repoId: 'repo',
  worktreeId: 'tree',
  projectKey: 'tree',
  projectLabel: 'tree'
}
const state = {
  schemaVersion: 7,
  worktreeFingerprint: '[]',
  sessions: [],
  scanState: {
    enabled: false,
    lastScanStartedAt: null,
    lastScanCompletedAt: null,
    lastScanError: null
  }
}
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`)
const claudeZero = {
  inputTokens: 0,
  outputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  cacheWrite1hTokens: 0
}
const claudePriced = {
  ...row,
  model: 'claude-sonnet-4-5',
  turnCount: 1,
  zeroCacheReadTurnCount: 0,
  inputTokens: 1_000_000,
  outputTokens: 100_000,
  cacheReadTokens: 500_000,
  cacheWriteTokens: 200_000,
  cacheWrite1hTokens: 100_000,
  longContext: {
    inputTokens: 300_000,
    outputTokens: 25_000,
    cacheReadTokens: 200_000,
    cacheWriteTokens: 80_000,
    cacheWrite1hTokens: 50_000
  }
}
const claudeUnknown = {
  ...row,
  ...claudeZero,
  model: null,
  turnCount: 1,
  zeroCacheReadTurnCount: 0,
  cacheReadTokens: 100,
  worktreeId: null
}
const claudeState = {
  ...state,
  processedFiles: [],
  dailyAggregates: [claudePriced, claudeUnknown, { ...claudeUnknown, ...claudeZero, day: next }]
}
const [claudeDay, emptyDay] = claudeDaily(claudeState, 'all', 'all')
close(claudeDay.estimatedCostUsd, 7.185)
assert.equal(claudeDay.hasUnpricedUsage, true)
assert.deepEqual([emptyDay.estimatedCostUsd, emptyDay.hasUnpricedUsage], [null, false])
assert.equal(claudeDaily(claudeState, 'tavro', 'all')[0].hasUnpricedUsage, false)
close(claudeSummary(claudeState, 'all', 'all').estimatedCostUsd, 7.185)
const codexPriced = {
  ...row,
  model: 'gpt-5.4',
  eventCount: 1,
  hasInferredPricing: false,
  inputTokens: 1_200_000,
  cachedInputTokens: 400_000,
  outputTokens: 100_000,
  reasoningOutputTokens: 10_000,
  totalTokens: 1_300_000,
  longContextInputTokens: 400_000,
  longContextCachedInputTokens: 100_000,
  longContextOutputTokens: 40_000
}
const codexUnknown = {
  ...codexPriced,
  model: 'uncatalogued',
  worktreeId: null,
  inputTokens: 0,
  cachedInputTokens: 0,
  outputTokens: 0,
  reasoningOutputTokens: 100,
  totalTokens: 0,
  longContextInputTokens: 0,
  longContextCachedInputTokens: 0,
  longContextOutputTokens: 0
}
const codexState = { ...state, processedFiles: [], dailyAggregates: [codexPriced, codexUnknown] }
const [codexDay] = codexDaily(codexState, 'all', 'all')
close(codexDay.estimatedCostUsd, 4.675)
assert.equal(codexDay.hasUnpricedUsage, true)
assert.equal(codexDaily(codexState, 'tavro', 'all')[0].hasUnpricedUsage, false)
close(codexSummary(codexState, 'all', 'all').estimatedCostUsd, 4.675)

async function run() {
  const dir = await fs.mkdtemp(join(tmpdir(), 'tavro-daily-cost-'))
  try {
    const dbPath = join(dir, 'opencode.db')
    process.env.OPENCODE_DB = dbPath
    writeOpenCodeUsageDatabase(dbPath, {
      generation: 'v1',
      legacySessions: [{ id: 's', directory: dir }]
    })
    const db = new DatabaseSync(dbPath)
    try {
      const put = db.prepare(
        'INSERT INTO message (id, session_id, time_created, time_updated, data) VALUES (?, ?, ?, ?, ?)'
      )
      const rows = [
        [start, 1.25],
        [start, 0],
        [start, null],
        [next, 0],
        ['2026-12-03', undefined]
      ]
      rows.forEach(([day, cost], index) => {
        const ts = new Date(`${day}T12:00:00`).getTime()
        put.run(
          `m${index}`,
          's',
          ts,
          ts,
          JSON.stringify({ role: 'assistant', tokens: { input: 10 }, cost, modelID: 'example' })
        )
      })
    } finally {
      db.close()
    }
    const parsed = await parseOpenCodeUsageDatabase(dbPath, () => null)
    const open = openDaily(parsed.dailyAggregates)
    assert.deepEqual(
      open.map((r) => [r.inputTokens, r.estimatedCostUsd, r.hasUnpricedUsage]),
      [
        [30, 1.25, true],
        [10, 0, false],
        [10, null, true]
      ]
    )
    const legacy = {
      ...parsed,
      dailyAggregates: parsed.dailyAggregates.map(
        ({ hasUnpricedUsage: _omitted, ...entry }) => entry
      )
    }
    assert.deepEqual(
      openDaily(legacy.dailyAggregates).map((r) => [r.estimatedCostUsd, r.hasUnpricedUsage]),
      [
        [1.25, undefined],
        [0, false],
        [null, true]
      ]
    )
    for (const entries of [
      [...legacy.dailyAggregates, { ...legacy.dailyAggregates[2], day: start }],
      [{ ...legacy.dailyAggregates[2], day: start }, ...legacy.dailyAggregates]
    ]) {
      assert.equal(openDaily(entries)[0].hasUnpricedUsage, true)
    }
    let databaseReads = 0
    const rebuilt = await scanOpenCodeUsageDatabases([], [legacy], () => {
      databaseReads++
    })
    assert.equal(databaseReads, 1)
    assert.deepEqual(openDaily(rebuilt.dailyAggregates), open)
    await scanOpenCodeUsageDatabases([], rebuilt.processedDatabases, () => {
      databaseReads++
    })
    assert.equal(databaseReads, 1)
    for (const [cost, expected] of [
      [0, 0],
      [null, null],
      [-0.1, null],
      ['0', null],
      [0.125, 0.125]
    ]) {
      const source = parseOpenCodeUsageRow({
        session_id: 's',
        time_created: 1_790_000_000_000,
        data: JSON.stringify({ cost, tokens: { input: 1 } })
      })
      assert.equal(source.estimatedCostUsd, expected)
    }
    const migrated = join(dir, 'migrated.db')
    writeOpenCodeUsageDatabase(migrated, {
      generation: 'migrated',
      legacySessions: [{ id: 's', directory: dir, tokensInput: 50, cost: 1.25 }],
      v2Sessions: [{ id: 's', directory: dir, tokensInput: 100, cost: 0 }]
    })
    const migratedDb = new DatabaseSync(migrated)
    try {
      migratedDb.exec('ALTER TABLE session_v2 RENAME COLUMN cost TO old_cost')
      migratedDb
        .prepare(
          'INSERT INTO session_v2 SELECT ?,project_id,workspace_id,parent_id,fork_session_id,fork_boundary,slug,directory,path,title,version,share_url,summary_additions,summary_deletions,summary_files,summary_diffs,metadata,old_cost,tokens_input,tokens_output,tokens_reasoning,tokens_cache_read,tokens_cache_write,revert,permission,agent,model,time_created,time_updated,time_compacting,time_archived,time_suspended,resume_attempts,time_idle,time_viewed,idle_outcome FROM session_v2 WHERE id=?'
        )
        .run('new', 's')
    } finally {
      migratedDb.close()
    }
    const migration = await parseOpenCodeUsageDatabase(migrated, () => null)
    assert.equal(migration.sessions.find((s) => s.sessionId === 'new').estimatedCostUsd, null)
    assert.equal(migration.sessions.find((s) => s.sessionId === 's').estimatedCostUsd, 1.25)
    const openState = { ...state, processedDatabases: [], dailyAggregates: parsed.dailyAggregates }
    await Promise.all([
      fs.writeFile(join(dir, 'tavro-claude-usage.json'), serializeClaudeUsageReport(claudeState)),
      fs.writeFile(join(dir, 'tavro-codex-usage.json'), JSON.stringify(codexState)),
      fs.writeFile(join(dir, 'tavro-opencode-usage.json'), JSON.stringify(openState))
    ])
    const service = createUsageService({
      userDataPath: dir,
      signal: new AbortController().signal,
      readCatalog: async () => ({ repoIds: [], worktreesByRepo: [] }),
      claudeProfileDirs: async () => [],
      telemetry: { isEnabled: async () => false, capture: async () => false }
    })
    try {
      const transport = {
        invoke: async (method, args) =>
          JSON.parse(JSON.stringify(await service.invoke(method, args, false)))
      }
      for (const [provider, expected] of [
        ['claudeUsage', claudeDay],
        ['codexUsage', codexDay],
        ['openCodeUsage', open[0]]
      ]) {
        const api = createUsageProviderApi(transport, provider)
        const args = { scope: 'all', range: 'all' }
        assert.deepEqual((await api.getSnapshot(args)).daily[0], expected)
        assert.deepEqual((await api.getDaily(args))[0], expected)
      }
    } finally {
      await service.stop()
    }
    console.log(
      JSON.stringify({
        claudeUsd: claudeDay.estimatedCostUsd,
        codexUsd: codexDay.estimatedCostUsd,
        openCodeDaily: open.map(({ day, estimatedCostUsd, hasUnpricedUsage }) => ({
          day,
          estimatedCostUsd,
          hasUnpricedUsage
        })),
        openCodeLegacy: 'ambiguous subtotal preserved; source rebuilt once and cache reused',
        openCodeMigrated:
          'new source without cost stays unknown; migration preserves known subtotal',
        serviceAndPreloadQueries: 6
      })
    )
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
