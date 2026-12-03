import * as z from 'zod'
import { lazyZodSchema } from '../schema/lazy-zod-schema'
import {
  isKnownTimeZone,
  unknownTimeZoneMessage
} from '../automations/scheduling/automation-schedule-calendar'

const MINUTES_PER_DAY = 24 * 60
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const Minute = lazyZodSchema(() =>
  z
    .number()
    .int()
    .min(0)
    .max(MINUTES_PER_DAY - 1)
)

export const BotWorkHourWindowSchema = lazyZodSchema(() =>
  z
    .object({
      startMinute: Minute,
      endMinute: Minute,
      weekdays: z.array(z.number().int().min(1).max(7)).min(1).max(7)
    })
    .strict()
)

export const BotWorkHoursSchema = lazyZodSchema(() =>
  z
    .object({
      timeZone: z
        .string()
        .min(1)
        .superRefine((timeZone, context) => {
          if (!isKnownTimeZone(timeZone)) {
            context.addIssue({ code: 'custom', message: unknownTimeZoneMessage(timeZone) })
          }
        })
        .optional(),
      windows: z.array(BotWorkHourWindowSchema)
    })
    .strict()
)

export type BotWorkHours = z.infer<typeof BotWorkHoursSchema>
export type BotWorkHourWindow = z.infer<typeof BotWorkHourWindowSchema>
type WorkingBot = { workHours?: BotWorkHours }

/** Legacy employee windows use Sunday=1 and attribute an overnight tail to its starting day. */
export function botWorkingNow(bot: WorkingBot, now = Date.now()): boolean {
  if (!bot.workHours) {
    return true
  }
  const { timeZone, windows } = BotWorkHoursSchema.parse(bot.workHours)
  if (windows.length === 0) {
    return true
  }
  const parts = new Intl.DateTimeFormat('en-US', {
    ...(timeZone ? { timeZone } : {}),
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23'
  }).formatToParts(now)
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value
  const weekday = WEEKDAYS.indexOf(part('weekday') ?? '') + 1
  const minute = Number(part('hour')) * 60 + Number(part('minute'))
  const previousWeekday = weekday === 1 ? 7 : weekday - 1
  return windows.some(({ startMinute: start, endMinute: end, weekdays }) => {
    if (start === end) {
      return weekdays.includes(weekday)
    }
    if (start < end) {
      return weekdays.includes(weekday) && minute >= start && minute < end
    }
    return minute >= start
      ? weekdays.includes(weekday)
      : minute < end && weekdays.includes(previousWeekday)
  })
}
