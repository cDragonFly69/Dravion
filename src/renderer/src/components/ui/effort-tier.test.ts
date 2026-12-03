import { describe, expect, it } from 'vitest'
import { resolveEffortTier } from './effort-tier'

describe('resolveEffortTier', () => {
  it('maps canonical effort values to distinct visual tiers', () => {
    expect(resolveEffortTier('off', 0, 5)).toBe('off')
    expect(resolveEffortTier('none', 0, 5)).toBe('off')
    expect(resolveEffortTier('minimal', 0, 5)).toBe('low')
    expect(resolveEffortTier('low', 0, 5)).toBe('low')
    expect(resolveEffortTier('medium', 1, 5)).toBe('medium')
    expect(resolveEffortTier('high', 2, 5)).toBe('high')
    expect(resolveEffortTier('xhigh', 3, 5)).toBe('xhigh')
    expect(resolveEffortTier('extra_high', 3, 5)).toBe('xhigh')
    expect(resolveEffortTier('max', 4, 5)).toBe('max')
    expect(resolveEffortTier('ultracode', 5, 6)).toBe('max')
  })

  it('falls back to positional tiers for custom level identifiers', () => {
    expect(resolveEffortTier('custom-0', 0, 5)).toBe('low')
    expect(resolveEffortTier('custom-2', 2, 5)).toBe('medium')
    expect(resolveEffortTier('custom-3', 3, 5)).toBe('xhigh')
    expect(resolveEffortTier('custom-4', 4, 5)).toBe('max')
  })
})
