import { afterEach, expect, it, vi } from 'vitest'
import type {
  ProviderRateLimits,
  RateLimitState
} from '../../../shared/agent-usage/rate-limits/rate-limit-types'
import { createEmptyRateLimitState } from '../../../shared/agent-usage/rate-limits/rate-limit-state-factory'
import { fetchAntigravityRateLimits } from '../providers/antigravity/antigravity-usage-fetcher'
import type * as AntigravityUsageFetcher from '../providers/antigravity/antigravity-usage-fetcher'
import { AntigravityUsageCredentialStoreLockedError } from '../providers/antigravity/antigravity-usage-failure'
import { RateLimitService } from './rate-limit-service'

vi.mock('../providers/grok/grok-auth', () => ({
  readGrokAuthSession: () => ({ status: 'missing' })
}))
vi.mock('../providers/antigravity/antigravity-usage-fetcher', async (importOriginal) => ({
  ...(await importOriginal<typeof AntigravityUsageFetcher>()),
  fetchAntigravityRateLimits: vi.fn()
}))

class UsageService extends RateLimitService {
  override async getState(): Promise<RateLimitState> {
    return createEmptyRateLimitState({
      ...this.state,
      antigravityAuthConfigured: this.antigravityAuthConfigured
    })
  }

  seed(reading: ProviderRateLimits): void {
    this.updateState({ ...this.state, antigravity: reading })
  }

  poll(force = true): Promise<void> {
    return this.fetchAntigravityOnly({ force })
  }
}

const reading = (usedPercent: number): ProviderRateLimits => ({
  provider: 'antigravity',
  session: null,
  weekly: null,
  buckets: [
    {
      name: 'Gemini Models · 5h',
      usedPercent,
      windowMinutes: 300,
      resetsAt: null,
      resetDescription: null
    }
  ],
  updatedAt: 1_796_000_000_000,
  status: 'ok',
  error: null
})

afterEach(() => {
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

it('clears old quota immediately on account change and discards the delayed outgoing response', async () => {
  const service = new UsageService()
  service.setAntigravityUsageLaunchResolver(async () => ({
    command: process.execPath,
    env: {},
    authConfigured: true
  }))
  const old = Promise.withResolvers<ProviderRateLimits>()
  const started = Promise.withResolvers<AbortSignal>()
  vi.mocked(fetchAntigravityRateLimits)
    .mockImplementationOnce(({ signal }) => {
      started.resolve(signal)
      return old.promise
    })
    .mockResolvedValueOnce(reading(20))
  service.seed(reading(40))
  const poll = service.poll()
  const oldSignal = await started.promise
  const snapshots: RateLimitState[] = []
  const detach = service.onStateChange((state) => snapshots.push(state))
  const changed = service.refreshForAntigravityAccountChange()
  try {
    expect((await service.getState()).antigravity?.buckets).toBeUndefined()
    expect(oldSignal.aborted).toBe(true)
    old.resolve(reading(90))
    await Promise.all([poll, changed])
    expect((await service.getState()).antigravity?.buckets?.[0]?.usedPercent).toBe(20)
    expect(snapshots.some((state) => state.antigravity?.buckets?.[0]?.usedPercent === 90)).toBe(
      false
    )
  } finally {
    old.resolve(reading(90))
    detach()
    service.stop()
  }
})

it('does not retain quota after failure when the CLI does not identify the reading account', async () => {
  const service = new UsageService()
  service.setAntigravityUsageLaunchResolver(async () => ({
    command: process.execPath,
    env: {},
    authConfigured: true
  }))
  service.seed(reading(60))
  vi.mocked(fetchAntigravityRateLimits).mockResolvedValue({
    provider: 'antigravity',
    session: null,
    weekly: null,
    status: 'error',
    error: 'request failed',
    updatedAt: 1_796_000_000_000
  })
  try {
    await service.poll()
    expect((await service.getState()).antigravity).toMatchObject({
      status: 'error',
      error: 'request failed'
    })
    expect((await service.getState()).antigravity?.buckets).toBeUndefined()
  } finally {
    service.stop()
  }
})

it('stops automated eligibility retries until user refresh or account change', async () => {
  const service = new UsageService()
  service.setAntigravityUsageLaunchResolver(async () => ({
    command: process.execPath,
    env: {},
    authConfigured: true
  }))
  service.seed({
    provider: 'antigravity',
    session: null,
    weekly: null,
    status: 'unavailable',
    error: 'Verify account',
    updatedAt: 1,
    usageMetadata: { failureKind: 'no-subscription' }
  })
  vi.mocked(fetchAntigravityRateLimits).mockResolvedValue(reading(20))
  try {
    await service.poll(false)
    expect((await service.getState()).antigravity?.usageMetadata?.failureKind).toBe(
      'no-subscription'
    )
    await service.poll(true)
    expect((await service.getState()).antigravity?.buckets?.[0]?.usedPercent).toBe(20)
  } finally {
    service.stop()
  }
})

it('reports a locked credential store without mislabeling it as a missing CLI', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  const service = new UsageService()
  service.setAntigravityUsageLaunchResolver(async () => {
    throw new AntigravityUsageCredentialStoreLockedError()
  })
  try {
    await service.poll()
    expect((await service.getState()).antigravity).toMatchObject({
      status: 'error',
      usageMetadata: { failureKind: 'keychain-unavailable' }
    })
  } finally {
    service.stop()
  }
})
