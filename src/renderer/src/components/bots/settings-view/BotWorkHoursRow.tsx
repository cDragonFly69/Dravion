import { useContext, useRef, useState } from 'react'
import { CalendarClock, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { Bot } from '../../../../../shared/bot-types'
import type { BotUpdateParams } from '../../../../../shared/rpc-contract/bots-params'
import { SettingsControlsOffContext, SettingsInsetRow } from './BotSettingsRows'
import { BotWorkHoursDialog } from './BotWorkHoursDialog'

export function BotWorkHoursRow({
  bot,
  update,
  button = false
}: {
  bot: Bot
  update: (updates: BotUpdateParams['updates']) => Promise<Bot | null>
  button?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const disabled = useContext(SettingsControlsOffContext)
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLDivElement>(null)
  const count = bot.workHours?.windows.length ?? 0
  return (
    <>
      <div ref={trigger}>
        {button ? (
          <Button variant="outline" size="sm" disabled={disabled} onClick={() => setOpen(true)}>
            <CalendarClock />
            {t('bots.employeeSettings.setHours', 'Set working hours')}
          </Button>
        ) : (
          <SettingsInsetRow
            icon={<Clock />}
            title={t('bots.workHours.title', 'Working hours')}
            value={
              count
                ? t('bots.workHours.summary', '{{count}} periods · {{zone}}', {
                    count,
                    zone:
                      bot.workHours?.timeZone ?? t('bots.workHours.hostTimeZone', 'Computer time')
                  })
                : t('bots.workHours.always', 'Available all day')
            }
            onOpen={() => setOpen(true)}
          />
        )}
      </div>
      {open ? (
        <BotWorkHoursDialog
          value={bot.workHours}
          disabled={disabled}
          onClose={() => {
            setOpen(false)
            trigger.current?.querySelector('button')?.focus()
          }}
          onSave={async (workHours) => {
            if (!(await update({ workHours }))) {
              throw new Error(t('bots.workHours.saveFailed', 'Could not save working hours.'))
            }
          }}
        />
      ) : null}
    </>
  )
}
