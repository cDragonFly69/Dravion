import { useId, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { useTranslate } from '@/i18n/use-translate'
import { createNonSecureContextUuid as createBrowserUuid } from '../../../../../shared/identifiers/non-secure-context-uuid'
import { getUiWeekdayNames } from '@/i18n/weekday-names'
import {
  BotWorkHoursSchema,
  type BotWorkHours,
  type BotWorkHourWindow
} from '../../../../../shared/bots/bot-work-hours'

const weekdayWindow = (): BotWorkHourWindow => ({
  weekdays: [2, 3, 4, 5, 6],
  startMinute: 540,
  endMinute: 1080
})
const timeText = (minute: number): string =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`
const timeMinute = (value: string): number => {
  if (!/^\d{2}:\d{2}$/.test(value)) {
    return Number.NaN
  }
  const [hour, minute] = value.split(':').map(Number)
  return hour * 60 + minute
}

export function BotWorkHoursDialog({
  value,
  disabled,
  onSave,
  onClose
}: {
  value?: BotWorkHours
  disabled?: boolean
  onSave: (hours: BotWorkHours | null) => Promise<void>
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const id = useId()
  const days = getUiWeekdayNames()
  const [timeZone, setTimeZone] = useState(
    value?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  )
  const [always, setAlways] = useState(!value?.windows.length)
  const [windows, setWindows] = useState(() =>
    (value?.windows.length ? value.windows : [weekdayWindow()]).map((window) => ({
      ...window,
      id: createBrowserUuid()
    }))
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const parsed = BotWorkHoursSchema.safeParse({
    ...(timeZone.trim() ? { timeZone: timeZone.trim() } : {}),
    windows: always ? [] : windows.map(({ id: _id, ...window }) => window)
  })
  const invalidZone =
    !parsed.success && parsed.error.issues.some((issue) => issue.path[0] === 'timeZone')
  const patchWindow = (index: number, patch: Partial<BotWorkHourWindow>): void => {
    setWindows((current) =>
      current.map((entry, i) => (i === index ? { ...entry, ...patch } : entry))
    )
    setError(null)
  }
  const save = async (): Promise<void> => {
    if (!always && !parsed.success) {
      setError(
        t(
          'bots.workHours.invalid',
          'Choose a valid time zone, at least one day and valid start and end times.'
        )
      )
      return
    }
    setSaving(true)
    setError(null)
    await Promise.resolve()
      .then(() => onSave(always ? null : parsed.data!))
      .then(onClose)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)))
      .finally(() => setSaving(false))
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) {
          onClose()
        }
      }}
    >
      <DialogContent size="default" scrollable className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t('bots.workHours.title', 'Working hours')}</DialogTitle>
          <DialogDescription>
            {t(
              'bots.workHours.description',
              'Background tasks wait outside these hours. Manual messages and Run now remain available. Work already running can finish.'
            )}
          </DialogDescription>
        </DialogHeader>
        <form
          id={id}
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
        >
          <fieldset disabled={disabled || saving} className="space-y-4">
            <label className="flex items-center justify-between gap-3 text-sm">
              {t('bots.workHours.always', 'Available all day')}
              <Switch checked={always} onCheckedChange={setAlways} />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span>{t('bots.workHours.timeZone', 'Time zone')}</span>
              <Input
                autoFocus
                value={timeZone}
                placeholder={t('bots.workHours.timeZoneExample', 'Asia/Shanghai')}
                aria-invalid={!always && invalidZone}
                onChange={(event) => {
                  setTimeZone(event.target.value)
                  setError(null)
                }}
              />
            </label>
            {!always ? (
              <div className="space-y-3">
                {windows.map((window, index) => (
                  <fieldset
                    key={window.id}
                    aria-labelledby={`${id}-${window.id}`}
                    className="space-y-3 rounded-md border border-border p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 id={`${id}-${window.id}`} className="text-sm font-medium">
                        {t('bots.workHours.period', 'Period {{number}}', { number: index + 1 })}
                      </h3>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={windows.length === 1}
                        aria-label={t('bots.workHours.remove', 'Remove period {{number}}', {
                          number: index + 1
                        })}
                        onClick={() =>
                          setWindows((current) => current.filter((entry) => entry.id !== window.id))
                        }
                      >
                        <Trash2 />
                      </Button>
                    </div>
                    <div
                      className="flex flex-wrap gap-1.5"
                      role="group"
                      aria-label={t('bots.workHours.days', 'Days of the week')}
                    >
                      {days.map((day, dayIndex) => {
                        const weekday = dayIndex + 1
                        const selected = window.weekdays.includes(weekday)
                        return (
                          <Button
                            key={day}
                            type="button"
                            variant={selected ? 'secondary' : 'outline'}
                            size="sm"
                            className="min-h-9"
                            aria-pressed={selected}
                            onClick={() =>
                              patchWindow(index, {
                                weekdays: selected
                                  ? window.weekdays.filter((value) => value !== weekday)
                                  : [...window.weekdays, weekday].sort()
                              })
                            }
                          >
                            {day}
                          </Button>
                        )
                      })}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="space-y-1.5 text-xs">
                        <span>{t('bots.workHours.start', 'Start')}</span>
                        <Input
                          type="time"
                          required
                          value={
                            Number.isFinite(window.startMinute) ? timeText(window.startMinute) : ''
                          }
                          onChange={(event) =>
                            patchWindow(index, { startMinute: timeMinute(event.target.value) })
                          }
                        />
                      </label>
                      <label className="space-y-1.5 text-xs">
                        <span>{t('bots.workHours.end', 'End')}</span>
                        <Input
                          type="time"
                          required
                          value={
                            Number.isFinite(window.endMinute) ? timeText(window.endMinute) : ''
                          }
                          onChange={(event) =>
                            patchWindow(index, { endMinute: timeMinute(event.target.value) })
                          }
                        />
                      </label>
                    </div>
                  </fieldset>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setWindows((current) => [
                      ...current,
                      { ...weekdayWindow(), id: createBrowserUuid() }
                    ])
                  }
                >
                  <Plus />
                  {t('bots.workHours.add', 'Add period')}
                </Button>
                <p className="text-xs text-muted-foreground">
                  {t(
                    'bots.workHours.overnight',
                    'An end before the start continues into the next day. Equal times cover the whole selected day. An empty time zone follows the bot’s computer.'
                  )}
                </p>
              </div>
            ) : null}
          </fieldset>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </form>
        <DialogFooter>
          <Button variant="ghost" disabled={saving} onClick={onClose}>
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button type="submit" form={id} disabled={disabled || saving}>
            {saving ? t('bots.workHours.saving', 'Saving…') : t('bots.workHours.save', 'Save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
