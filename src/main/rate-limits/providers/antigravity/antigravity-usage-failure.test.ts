import { afterEach, expect, it, vi } from 'vitest'
import {
  AntigravityUsageCredentialStoreLockedError,
  antigravityFailureReading,
  describeAntigravityThrownError,
  parseAntigravityUsageError
} from './antigravity-usage-failure'
import { fetchAntigravityRateLimits } from './antigravity-usage-fetcher'

// Official agy 1.5.21 error envelope; private URL replaced with a synthetic secret marker.
const ineligibleReply = {
  conversation_id: '',
  status: 'ERROR',
  response: '',
  error:
    'Eligibility check failed: Your current account is not eligible for Antigravity. Verify your account to continue. Alternatively, try signing in with another personal Google account. Please verify your account in your browser to continue: https://example.invalid/verify?token=private-marker',
  duration_seconds: 1,
  num_turns: 0,
  usage: {
    input_tokens: 0,
    output_tokens: 0,
    thinking_tokens: 0,
    cache_read_tokens: 0,
    total_tokens: 0
  },
  finished_reason: 'error'
}

afterEach(() => vi.restoreAllMocks())

it('recognizes official eligibility rejection without publishing or logging auth URLs', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const reading = await fetchAntigravityRateLimits({
    launch: { command: process.execPath, env: {}, authConfigured: true },
    signal: new AbortController().signal,
    resolveCwd: () => process.cwd(),
    runCommand: async (spec) => ({
      code: spec.args?.includes('--version') ? 0 : 1,
      signal: null,
      timedOut: false,
      stderr: '',
      stdout: spec.args?.includes('--version') ? '1.5.21' : JSON.stringify(ineligibleReply)
    })
  })
  expect(reading).toMatchObject({
    status: 'unavailable',
    usageMetadata: { failureKind: 'no-subscription' },
    error:
      'Your Google account needs Antigravity eligibility verification. Open Antigravity to verify your account, or choose another eligible account, then refresh quota.'
  })
  expect(JSON.stringify({ reading, logs: warn.mock.calls })).not.toMatch(
    /private-marker|https:\/\//
  )
})

it.each([
  ['authentication required', 'missing-credentials'],
  ['invalid_grant: token expired', 'stale-token'],
  ['dial tcp: connection refused', 'network'],
  ['context canceled', 'usage-unavailable']
])('classifies official ERROR text without returning it: %s', (error, kind) => {
  expect(
    parseAntigravityUsageError(JSON.stringify({ status: 'ERROR', error, response: '' }))
  ).toMatchObject({ kind })
})

it('preserves only safe categories from credential-store and process exceptions', () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  const locked = antigravityFailureReading(
    describeAntigravityThrownError(new AntigravityUsageCredentialStoreLockedError()),
    'prepare',
    1
  )
  expect(locked).toMatchObject({
    status: 'error',
    usageMetadata: { failureKind: 'keychain-unavailable' }
  })
  const error = Object.assign(new Error('sensitive token=private-marker'), { code: 'ECONNREFUSED' })
  expect(describeAntigravityThrownError(error)).toMatchObject({
    kind: 'network',
    code: 'ECONNREFUSED',
    errorType: 'Error'
  })
  expect(JSON.stringify(describeAntigravityThrownError(error))).not.toContain('private-marker')
  expect(
    describeAntigravityThrownError(new TypeError('sensitive token=private-marker'))
  ).toMatchObject({ kind: 'unknown', errorType: 'TypeError' })
})
