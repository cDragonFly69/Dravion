import { describe, expect, it } from 'vitest'
import { BotWorkHoursSchema, botWorkingNow, type BotWorkHours } from './bot-work-hours'

const at = (time: string) => Date.parse(time)
const night: BotWorkHours = {
  timeZone: 'Asia/Shanghai',
  windows: [{ startMinute: 22 * 60, endMinute: 2 * 60, weekdays: [6] }]
}

describe('employee work-hour compatibility', () => {
  it('keeps an overnight tail on its starting weekday with an exclusive end', () => {
    expect(botWorkingNow({ workHours: night }, at('2026-11-27T13:59:59Z'))).toBe(false)
    expect(botWorkingNow({ workHours: night }, at('2026-11-27T14:00:00Z'))).toBe(true)
    expect(botWorkingNow({ workHours: night }, at('2026-11-27T17:59:59Z'))).toBe(true)
    expect(botWorkingNow({ workHours: night }, at('2026-11-27T18:00:00Z'))).toBe(false)
    expect(botWorkingNow({ workHours: night }, at('2026-11-28T14:00:00Z'))).toBe(false)
  })

  it('treats no windows as unrestricted and equal endpoints as the selected whole day', () => {
    expect(botWorkingNow({})).toBe(true)
    expect(botWorkingNow({ workHours: { windows: [] } })).toBe(true)
    const wholeFriday = {
      timeZone: 'UTC',
      windows: [{ startMinute: 600, endMinute: 600, weekdays: [6] }]
    }
    expect(botWorkingNow({ workHours: wholeFriday }, at('2026-11-27T00:00:00Z'))).toBe(true)
    expect(botWorkingNow({ workHours: wholeFriday }, at('2026-11-28T00:00:00Z'))).toBe(false)
  })

  it('uses local wall time through both DST occurrences and unions multiple windows', () => {
    const workHours = {
      timeZone: 'America/New_York',
      windows: [
        { startMinute: 60, endMinute: 120, weekdays: [1] },
        { startMinute: 600, endMinute: 660, weekdays: [2] }
      ]
    }
    expect(botWorkingNow({ workHours }, at('2026-11-01T05:30:00Z'))).toBe(true)
    expect(botWorkingNow({ workHours }, at('2026-11-01T06:30:00Z'))).toBe(true)
    expect(botWorkingNow({ workHours }, at('2026-11-01T07:00:00Z'))).toBe(false)
    expect(botWorkingNow({ workHours }, at('2026-11-02T15:00:00Z'))).toBe(true)
  })

  it('rejects malformed timezones and windows instead of broadening availability', () => {
    for (const workHours of [
      { ...night, timeZone: 'Unknown/Nowhere' },
      { ...night, timeZone: '' },
      { ...night, windows: [{ startMinute: -1, endMinute: 0, weekdays: [1] }] },
      { ...night, windows: [{ startMinute: 0, endMinute: 1440, weekdays: [1] }] },
      { ...night, windows: [{ startMinute: 0, endMinute: 1.5, weekdays: [1] }] },
      { ...night, windows: [{ startMinute: 0, endMinute: 1, weekdays: [] }] },
      { ...night, windows: [{ startMinute: 0, endMinute: 1, weekdays: [0] }] },
      { ...night, windows: [{ startMinute: 0, endMinute: 1, weekdays: [8] }] },
      { ...night, unrestricted: true }
    ]) {
      expect(BotWorkHoursSchema.safeParse(workHours).success).toBe(false)
    }
    expect(() => botWorkingNow({ workHours: { ...night, timeZone: 'Unknown/Nowhere' } })).toThrow()
  })
})
