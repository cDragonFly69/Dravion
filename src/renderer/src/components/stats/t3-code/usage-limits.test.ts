import { describe, expect, it } from 'vitest'
import { elapsedShare, paceOf, paceRemainingPercent, remainingPercent } from './usage-limits'

describe('t3-code usage-limits', () => {
  const now = Date.UTC(2026, 11, 2, 12, 0, 0)

  it('clamps remaining percentage to [0, 100]', () => {
    expect(remainingPercent({ usedPercent: 18 })).toBe(82)
    expect(remainingPercent({ usedPercent: -10 })).toBe(100)
    expect(remainingPercent({ usedPercent: 145 })).toBe(0)
  })

  it('computes elapsed share, pace remaining percent, and pace category', () => {
    const fiveHoursMs = 5 * 60 * 60_000
    // 2.5h left out of 5h => 50% elapsed, 50% time remaining
    const halfLeft = {
      windowDurationMins: 300,
      resetsAt: now + fiveHoursMs / 2
    }
    expect(elapsedShare(halfLeft, now)).toBeCloseTo(0.5, 4)
    expect(paceRemainingPercent(halfLeft, now)).toBe(50)
    expect(paceOf({ ...halfLeft, usedPercent: 62 }, now)).toBe('ahead')
    expect(paceOf({ ...halfLeft, usedPercent: 52 }, now)).toBe('on')
    expect(paceOf({ ...halfLeft, usedPercent: 30 }, now)).toBe('under')
  })

  it('returns null pace when reset time or window duration is missing', () => {
    expect(paceOf({ usedPercent: 40, resetsAt: null, windowDurationMins: 300 }, now)).toBeNull()
    expect(paceOf({ usedPercent: 40, resetsAt: now + 60_000 }, now)).toBeNull()
  })
})
