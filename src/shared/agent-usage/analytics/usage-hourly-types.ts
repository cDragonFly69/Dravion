export type UsageHourlyPoint<DailyPoint extends { day: string }> = Omit<DailyPoint, 'day'> & {
  /** UTC ISO timestamp of a rolling hour bucket anchored at window.sinceTime. */
  hour: string
}

export type UsageTimeWindow = { sinceTime: string; untilTime: string }
