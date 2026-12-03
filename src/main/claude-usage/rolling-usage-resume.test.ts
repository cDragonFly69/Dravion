import { appendFile, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { readClaudeUsageScanFile } from './transcript-record-parser'
import { projectClaudeUsageScanFile } from './transcript-usage-projection'
import { hasClaudeUsageResumeProjection } from './transcript-resume-projection'

it('updates retained event maxima during a resumed stream without adding another turn', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'tavro-claude-hourly-resume-'))
  const path = join(directory, 'session.jsonl')
  const now = vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-03T12:00:00.000Z'))
  const row = (input: number, output: number) =>
    `${JSON.stringify({
      type: 'assistant',
      sessionId: 'session',
      requestId: 'request',
      timestamp: '2026-12-03T11:00:00.000Z',
      message: {
        id: 'message',
        model: 'claude-sonnet-4-6',
        usage: { input_tokens: input, output_tokens: output }
      }
    })}\n`
  try {
    await writeFile(
      path,
      `${JSON.stringify({ type: 'user', content: 'padding'.repeat(4000) })}\n${row(100, 10)}`
    )
    const first = await projectClaudeUsageScanFile(
      await readClaudeUsageScanFile(path),
      new Map(),
      () => true
    )
    await appendFile(path, row(200, 20))
    const resumed = await readClaudeUsageScanFile(path, first.parseResumeState)
    expect(resumed.resumed).toBe(true)
    const second = await projectClaudeUsageScanFile(resumed, new Map(), () => true, first)
    expect(second.sessions[0].turnCount).toBe(1)
    expect(second.sessions[0].usageEvents).toHaveLength(1)
    expect(second.sessions[0].usageEvents?.[0]).toMatchObject({
      inputTokens: 200,
      outputTokens: 20
    })
    expect(second.dailyAggregates[0]).toMatchObject({
      inputTokens: 200,
      outputTokens: 20,
      turnCount: 1
    })
    expect(first.sessions[0].usageEvents?.[0].inputTokens).toBe(100)
    expect(hasClaudeUsageResumeProjection(second)).toBe(true)
    second.sessions[0].usageEvents![0].inputTokens = 999
    expect(hasClaudeUsageResumeProjection(second)).toBe(false)
  } finally {
    now.mockRestore()
    await rm(directory, { recursive: true, force: true })
  }
})
