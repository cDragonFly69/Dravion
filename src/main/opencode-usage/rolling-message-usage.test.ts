import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import Database from '../sqlite/sync-database'
import { writeOpenCodeUsageDatabase } from './opencode-usage-sqlite-fixture'
import { parseOpenCodeUsageDatabase } from './scanner'
import { createUsageWorktreeResolver } from '../usage/worktree-attribution/usage-worktree-resolver'
import {
  createUsageTimeWindow,
  usageEventsInWindow
} from '../usage/reporting/range-query/usage-event-window'

it('keeps cumulative totals separate from timestamped messages across database generations', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'tavro-opencode-hourly-'))
  const path = join(directory, 'opencode.db')
  const until = Date.parse('2026-12-03T12:00:00.000Z')
  const now = vi.spyOn(Date, 'now').mockReturnValue(until)
  try {
    writeOpenCodeUsageDatabase(path, {
      generation: 'migrated',
      v2Sessions: [
        {
          id: 'complete',
          directory,
          tokensInput: 300,
          tokensOutput: 4,
          tokensCacheRead: 30,
          tokensCacheWrite: 6,
          timeUpdated: until - 60_000
        },
        { id: 'totals-only', directory, tokensInput: 500, timeUpdated: until - 60_000 },
        { id: 'pending-total', directory, timeUpdated: until - 60_000 }
      ],
      legacySessions: [{ id: 'legacy', directory, tokensInput: 5, timeUpdated: until - 60_000 }]
    })
    const db = new Database(path)
    try {
      const message = (
        input: number,
        output: number,
        read: number,
        write: number,
        timestamp: number
      ) =>
        JSON.stringify({
          role: 'assistant',
          modelID: 'model',
          time: { completed: timestamp },
          cost: 1,
          tokens: { input, output, reasoning: 0, cache: { read, write } }
        })
      const insert = db.prepare(
        'INSERT INTO session_message (id, session_id, type, seq, time_created, time_updated, data) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      insert.run(
        'old',
        'complete',
        'assistant',
        1,
        until - 25 * 3_600_000,
        until - 25 * 3_600_000,
        message(100, 1, 10, 2, until - 25 * 3_600_000)
      )
      insert.run(
        'new',
        'complete',
        'assistant',
        2,
        until - 3_600_000,
        until - 3_600_000,
        message(200, 3, 20, 4, until - 3_600_000)
      )
      insert.run(
        'pending',
        'pending-total',
        'assistant',
        1,
        until - 3_600_000,
        until - 3_600_000,
        message(7, 0, 0, 0, until - 3_600_000)
      )
      db.prepare(
        'INSERT INTO message (id, session_id, time_created, time_updated, data) VALUES (?, ?, ?, ?, ?)'
      ).run(
        'legacy-message',
        'legacy',
        until - 3_600_000,
        until - 3_600_000,
        message(5, 0, 0, 0, until - 3_600_000)
      )
    } finally {
      db.close()
    }
    const result = await parseOpenCodeUsageDatabase(path, await createUsageWorktreeResolver([]))
    const complete = result.sessions.find((session) => session.sessionId === 'complete')
    expect(complete).toMatchObject({
      totalInputTokens: 336,
      totalTokens: 340,
      hourlyUnavailable: false
    })
    expect(complete?.usageEvents).toHaveLength(2)
    expect(result.sessions.find((session) => session.sessionId === 'totals-only')).toMatchObject({
      totalInputTokens: 500,
      hourlyUnavailable: true,
      usageEvents: []
    })
    const events = usageEventsInWindow(
      result.sessions,
      'all',
      createUsageTimeWindow(new Date(until).toISOString())
    )
    expect(
      events
        .map((event) => [event.sessionId, event.inputTokens, event.cacheWriteInputTokens])
        .sort()
    ).toEqual([
      ['complete', 224, 4],
      ['legacy', 5, 0],
      ['pending-total', 7, 0]
    ])
  } finally {
    now.mockRestore()
    await rm(directory, { recursive: true, force: true })
  }
})
