import { describe, expect, it, vi } from 'vitest'
import type { PressAndHoldHost } from './macos-press-and-hold-default'
import { ensureMacPressAndHoldDefault } from './macos-press-and-hold-default'

function createHost(overrides: Partial<PressAndHoldHost> = {}): PressAndHoldHost {
  return {
    platform: 'darwin',
    resolveBundleIdentifier: () => 'com.stablyai.tavro',
    readRecord: () => ({
      version: 1,
      decision: 'applied',
      domain: 'com.stablyai.orca',
      decidedAt: '2026-11-29T00:00:00.000Z'
    }),
    writeRecord: vi.fn(),
    readDomainPreference: vi.fn<PressAndHoldHost['readDomainPreference']>(() => 'unset'),
    writeDomainPreference: vi.fn(() => true),
    now: () => '2026-11-30T00:00:00.000Z',
    ...overrides
  }
}

describe('macOS press-and-hold default', () => {
  it('applies the preference in the new bundle domain after a bundle ID change', () => {
    const host = createHost()

    expect(ensureMacPressAndHoldDefault(host)).toBe('applied')
    expect(host.readDomainPreference).toHaveBeenCalledWith('com.stablyai.tavro')
    expect(host.writeDomainPreference).toHaveBeenCalledWith('com.stablyai.tavro', false)
    expect(host.writeRecord).toHaveBeenCalledWith({
      version: 1,
      decision: 'applied',
      domain: 'com.stablyai.tavro',
      decidedAt: '2026-11-30T00:00:00.000Z'
    })
  })

  it('keeps the prior no-op behavior when the recorded domain still matches', () => {
    const host = createHost({
      readRecord: () => ({
        version: 1,
        decision: 'applied',
        domain: 'com.stablyai.tavro',
        decidedAt: '2026-11-29T00:00:00.000Z'
      })
    })

    expect(ensureMacPressAndHoldDefault(host)).toBe('already-decided')
    expect(host.readDomainPreference).not.toHaveBeenCalled()
    expect(host.writeDomainPreference).not.toHaveBeenCalled()
  })
})
