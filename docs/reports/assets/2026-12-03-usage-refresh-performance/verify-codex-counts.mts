import assert from 'node:assert/strict'
import { appendFile, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { scanCodexUsageFiles } from './src/main/codex-usage/scanner'

async function main() {
  const directory = await mkdtemp(join(tmpdir(), 'tavro-synthetic-usage-'))
  const paths = [join(directory, 'a.jsonl'), join(directory, 'b.jsonl')]
  const line = (value: unknown) => JSON.stringify(value) + '\n'
  const usage = (input: number, cached: number, output: number, reasoning: number) => ({
    input_tokens: input,
    cached_input_tokens: cached,
    output_tokens: output,
    reasoning_output_tokens: reasoning,
    total_tokens: input + output
  })
  const event = (timestamp: string, total: object, last: object) =>
    line({
      timestamp,
      type: 'event_msg',
      payload: {
        type: 'token_count',
        info: { total_token_usage: total, last_token_usage: last }
      }
    })
  const first = usage(100, 40, 10, 3)
  const contents =
    line({
      type: 'session_meta',
      payload: {
        id: 'synthetic-usage-refresh',
        cwd: '/synthetic/usage-refresh'
      }
    }) +
    line({ type: 'turn_context', payload: { model: 'gpt-5.4', turn_id: 'turn-one' } }) +
    event('2026-12-03T01:00:00.000Z', first, first) +
    line({ type: 'ignored', payload: { text: 'x'.repeat(16_384) } })
  type Result = Awaited<ReturnType<typeof scanCodexUsageFiles>>
  const projection = ({ sessions, dailyAggregates }: Result) =>
    JSON.parse(JSON.stringify({ sessions, dailyAggregates }))
  const checksum = (result: Result) =>
    createHash('sha256')
      .update(JSON.stringify(projection(result)))
      .digest('hex')
  const check = (result: Result, expected: number[]) => {
    assert.equal(result.sessions.length, 1)
    assert.equal(result.dailyAggregates.length, 1)
    const row = result.dailyAggregates[0]
    assert.deepEqual(
      [
        row.inputTokens,
        row.cachedInputTokens,
        row.outputTokens,
        row.reasoningOutputTokens,
        row.totalTokens,
        row.eventCount
      ],
      expected
    )
  }
  try {
    await Promise.all(paths.map((path) => writeFile(path, contents)))
    ;(globalThis as any).__usageAuditFiles = paths
    const cold = await scanCodexUsageFiles([], [])
    check(cold, [100, 40, 10, 3, 110, 1])
    assert.ok(cold.processedFiles[0].parseResumeState)
    assert.equal(cold.processedFiles[1].hasDeferredClaims, true)
    const warm = await scanCodexUsageFiles([], cold.processedFiles)
    assert.deepEqual(projection(warm), projection(cold))
    assert.equal(warm.processedFiles[0], cold.processedFiles[0])
    await appendFile(
      paths[0],
      line({
        type: 'turn_context',
        payload: {
          model: 'gpt-5.4',
          turn_id: 'turn-two'
        }
      }) + event('2026-12-03T02:00:00.000Z', usage(150, 60, 15, 4), usage(50, 20, 5, 1))
    )
    const resumed = await scanCodexUsageFiles([], warm.processedFiles)
    check(resumed, [150, 60, 15, 4, 165, 2])
    const rescanned = await scanCodexUsageFiles([], [])
    assert.deepEqual(projection(resumed), projection(rescanned))
    console.log(
      JSON.stringify({
        passed: true,
        synthetic: true,
        files: paths.length,
        initial: { tokens: 110, events: 1, checksum: checksum(cold) },
        appended: { tokens: 165, events: 2, checksum: checksum(resumed) },
        checks: [
          'duplicate file counted once',
          'warm cache equals cold scan',
          'append resume equals full rescan',
          'hardcoded token totals match'
        ]
      })
    )
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
