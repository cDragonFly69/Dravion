import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { RuntimeClient } from '../../../../src/cli/runtime/client'
import type { CodexUsageSnapshot } from '../../../../src/shared/agent-usage/analytics/codex-usage-types'

const client = new RuntimeClient(
  join(homedir(), 'Library/Application Support/Tavro'),
  12_000,
  null,
  null
)
const { result } = await client.call<CodexUsageSnapshot>('usage.call', {
  method: 'codexUsage:getSnapshot',
  params: { scope: 'tavro', range: '30d', limit: 0 }
})
assert.equal(result.scanState.enabled, true)
assert.equal(result.summary.hasAnyCodexData, true)
assert.ok(result.summary.sessions > 0)
assert.ok(result.summary.totalTokens > 0)
const receipt = {
  observedAt: new Date().toISOString(),
  route: 'live local usage.call / codexUsage:getSnapshot',
  scope: 'tavro',
  range: '30d',
  scanState: result.scanState,
  sessions: result.summary.sessions,
  totalTokens: result.summary.totalTokens,
  events: result.summary.events,
  days: result.daily.length,
  lastScanDurationMs:
    result.scanState.lastScanStartedAt !== null && result.scanState.lastScanCompletedAt !== null
      ? result.scanState.lastScanCompletedAt - result.scanState.lastScanStartedAt
      : null
}
writeFileSync(new URL('./verification/live-usage.json', import.meta.url), JSON.stringify(receipt, null, 2) + '\n')
console.log(JSON.stringify(receipt))
