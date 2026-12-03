/* oxlint-disable curly -- Keep the upstream formatters for source parity. */
// T3 Code usageFormat.ts @ 34846ca8d66b, MIT. See resources/licenses/t3-code/LICENSE.
import type { Translate } from '@/i18n/use-translate'

const CURRENCY = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})

const INTEGER = new Intl.NumberFormat('en-US')

// Clients pass their UI locale; English (and the server, which passes none) keeps en-US.
function formatLocale(locale: string | undefined): string {
  return locale === undefined || locale === 'en' ? 'en-US' : locale
}

const numberFormatters = new Map<string, Intl.NumberFormat>()

function numberFormatter(locale: string, currency: boolean): Intl.NumberFormat {
  if (locale === 'en-US') {
    return currency ? CURRENCY : INTEGER
  }
  const key = `${locale}:${currency}`
  let formatter = numberFormatters.get(key)
  if (formatter === undefined) {
    formatter = currency
      ? new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: 'USD',
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        })
      : new Intl.NumberFormat(locale)
    numberFormatters.set(key, formatter)
  }
  return formatter
}

export function formatUsd(value: number, locale?: string): string {
  return numberFormatter(formatLocale(locale), true).format(value)
}

export function formatUsageCost(
  value: number | null,
  partial: boolean,
  locale: string,
  t: Translate
): string {
  if (value === null) {
    return t('t3Usage.unpriced', 'Unpriced')
  }
  const amount = formatUsd(value, locale)
  return partial ? t('t3Usage.knownSubtotal', '{{amount}} (known)', { amount }) : amount
}

export function formatCount(value: number, locale?: string): string {
  return numberFormatter(formatLocale(locale), false).format(Math.round(value))
}

const TOKEN_SUFFIXES = ['K', 'M', 'B', 'T'] as const

export function formatTokens(value: number): string {
  if (Math.abs(Math.round(value)) < 1e3) {
    return INTEGER.format(Math.round(value))
  }
  let scaled = value / 1e3
  let unit = 0
  // Choose the unit after rounding, so 999,999 reads 1M rather than 1000K.
  while (Math.abs(Number(trim(scaled))) >= 1e3 && unit < TOKEN_SUFFIXES.length - 1) {
    scaled /= 1e3
    unit += 1
  }
  return `${trim(scaled)}${TOKEN_SUFFIXES[unit]}`
}

function trim(value: number): string {
  const abs = Math.abs(value)
  const digits = abs >= 100 ? 0 : abs >= 10 ? 1 : 2
  return value.toFixed(digits).replace(/\.0+$/, '')
}

export function formatPercent(share: number, digits = 1): string {
  const percent = share * 100
  const smallest = 10 ** -digits
  if (percent > 0 && percent < smallest) {
    return `<${smallest.toFixed(digits)}%`
  }
  return `${percent.toFixed(digits)}%`
}

export function formatDayShort(day: string, locale?: string): string {
  const [year, month, dayOfMonth] = day.split('-').map((part) => Number(part))
  if (year === undefined || month === undefined || dayOfMonth === undefined) {
    return day
  }
  const intlLocale = formatLocale(locale)
  if (intlLocale !== 'en-US') {
    const date = new Date(Date.UTC(year, month - 1, dayOfMonth))
    return Number.isNaN(date.getTime())
      ? day
      : dateTimeFormatter(intlLocale, { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(
          date
        )
  }
  const MONTHS = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec'
  ]
  return `${MONTHS[month - 1] ?? ''} ${dayOfMonth}`
}

const dateTimeFormatters = new Map<string, Intl.DateTimeFormat>()

function dateTimeFormatter(
  locale: string,
  options: Intl.DateTimeFormatOptions
): Intl.DateTimeFormat {
  if (options.timeZone === undefined) {
    return new Intl.DateTimeFormat(locale, options)
  }
  const key = JSON.stringify([locale, options])
  let formatter = dateTimeFormatters.get(key)
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat(locale, options)
    if (dateTimeFormatters.size >= 16) {
      dateTimeFormatters.clear()
    }
    dateTimeFormatters.set(key, formatter)
  }
  return formatter
}

const HOUR_MS = 60 * 60 * 1000

function hourOptions(hour12: boolean): Intl.DateTimeFormatOptions {
  return hour12 ? { hour: 'numeric', hour12: true } : { hour: '2-digit', hourCycle: 'h23' }
}

function formatHour(formatter: Intl.DateTimeFormat, date: Date, hour12: boolean): string {
  if (hour12) return formatter.format(date)
  // Rolling buckets can start between whole hours, but their labels always name the hour.
  return formatter
    .formatToParts(date)
    .map((part) => (part.type === 'hour' ? `${part.value}:00` : part.value))
    .join('')
}

/**
 * Repeated wall-clock hours during a fall-back transition include their short zone name so the
 * two distinct buckets remain distinguishable.
 */
export function formatHourShort(
  hourStart: string,
  timeZone?: string,
  hour12 = true,
  locale?: string
): string {
  const instant = new Date(hourStart)
  if (Number.isNaN(instant.getTime())) return hourStart
  const options = timeZone === undefined ? {} : { timeZone }
  const intlLocale = formatLocale(locale)
  const hourFormat = dateTimeFormatter(intlLocale, {
    ...options,
    ...hourOptions(hour12)
  })
  const wallHourFormat = dateTimeFormatter('en-CA', {
    ...options,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23'
  })
  const wallHour = wallHourFormat.format(instant)
  const isRepeatedHour = [-HOUR_MS, HOUR_MS].some(
    (offset) => wallHourFormat.format(new Date(instant.getTime() + offset)) === wallHour
  )

  if (!isRepeatedHour) return formatHour(hourFormat, instant, hour12)
  const zonedHourFormat = dateTimeFormatter(intlLocale, {
    ...options,
    ...hourOptions(hour12),
    timeZoneName: 'short'
  })
  return formatHour(zonedHourFormat, instant, hour12)
}

export function formatDateTimeShort(
  instant: string,
  timeZone?: string,
  hour12 = true,
  locale?: string
): string {
  const date = new Date(instant)
  if (Number.isNaN(date.getTime())) return instant
  const dateHourFormat = dateTimeFormatter(formatLocale(locale), {
    ...(timeZone === undefined ? {} : { timeZone }),
    month: 'short',
    day: 'numeric',
    ...hourOptions(hour12)
  })
  return formatHour(dateHourFormat, date, hour12)
}

export function formatRelativeHourShort(
  hourStart: string,
  relativeTo: string,
  timeZone?: string,
  hour12 = true,
  relativeDay: (hour: string, daysAgo: 0 | 1) => string = (hour, daysAgo) =>
    daysAgo === 0 ? `${hour} today` : `${hour} yesterday`,
  locale?: string
): string {
  const instant = new Date(hourStart)
  const reference = new Date(relativeTo)
  if (Number.isNaN(instant.getTime()) || Number.isNaN(reference.getTime())) {
    return formatDateTimeShort(hourStart, timeZone, hour12, locale)
  }

  const dayFormat = dateTimeFormatter('en-CA', {
    ...(timeZone === undefined ? {} : { timeZone }),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
  const instantDay = Date.parse(`${dayFormat.format(instant)}T00:00:00Z`)
  const referenceDay = Date.parse(`${dayFormat.format(reference)}T00:00:00Z`)
  const calendarDaysAgo = Math.round((referenceDay - instantDay) / (24 * HOUR_MS))
  const hour = formatHourShort(hourStart, timeZone, hour12, locale)

  if (calendarDaysAgo === 0 || calendarDaysAgo === 1) return relativeDay(hour, calendarDaysAgo)
  return formatDateTimeShort(hourStart, timeZone, hour12, locale)
}
