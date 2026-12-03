import { useContext, useEffect, useState } from 'react'
import { Clock, Eye, Pause, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { useNow } from '@/lib/window-activity/use-now'
import type { Bot } from '../../../../../shared/bot-types'
import { BOT_WORK_KINDS } from '../../../../../shared/bots/bot-change-scope'
import { botNeedsConfiguration } from '../../../../../shared/bots/bot-configuration'
import { botLookAround, lookAroundSupported } from '../../../../../shared/bots/bot-look-around'
import type { BotUpdateParams } from '../../../../../shared/rpc-contract/bots-params'
import type { BotWorkStatus as WorkStatus } from '../../../../../shared/rpc-contract/bots-work-params'
import { lookNow } from '../bot-up-next-actions'
import { createBotHostRead, useBotHostRead } from '../use-bot-host-read'
import { useBotHostReadState } from '../use-bot-host-read-state'
import { useBotNow } from '../use-bot-now'
import { useBotActivityRead } from '../use-bot-activity'
import type { BotSettingsPage } from './bot-settings-place'
import { SettingsControlsOffContext, SettingsInsetGroup } from './BotSettingsRows'
import { BotWorkHoursRow } from './BotWorkHoursRow'

const WORK_STATUS_CLOCK_MS = 60_000
const workStatusRead = createBotHostRead<WorkStatus>(
  'bots.work.status',
  (result: WorkStatus) => result,
  'Failed to read bot work status:',
  BOT_WORK_KINDS
)

export function BotWorkStatus({
  bot,
  update,
  open
}: {
  bot: Bot
  update: (updates: BotUpdateParams['updates']) => Promise<Bot | null>
  open: (page: BotSettingsPage) => void
}): React.JSX.Element {
  const t = useTranslate()
  const offline = useContext(SettingsControlsOffContext)
  const [saving, setSaving] = useState(false)
  const [starting, setStarting] = useState(false)
  const clock = useNow(WORK_STATUS_CLOCK_MS)
  const work = useBotHostRead(workStatusRead, bot)
  const read = useBotHostReadState(workStatusRead, bot)
  const activity = useBotActivityRead(bot)
  const now = useBotNow(bot)
  const invalid = botNeedsConfiguration(bot) || work?.configurationBlocked === true
  const periods = bot.workHours?.windows.length ?? 0
  const failed = read.state === 'failed' || read.refreshFailed
  const outsideHours = work?.workingHours.available === false && !invalid
  const supported = lookAroundSupported(bot.agent)
  const looking = activity?.upNext?.state.running === true
  const { id, hostId } = bot
  useEffect(() => {
    if (!offline) {
      workStatusRead.request({ id, hostId })
    }
  }, [clock, id, hostId, offline])

  const status = offline
    ? t('bots.employeeSettings.offline', 'Computer offline')
    : invalid
      ? t('bots.employeeSettings.invalid', 'Configuration needs attention')
      : failed
        ? t('bots.employeeSettings.readFailed', 'Could not read work status')
        : bot.paused
          ? t('bots.employeeSettings.paused', 'Paused')
          : !work
            ? t('bots.employeeSettings.loading', 'Reading work status…')
            : now.working > 0 || looking
              ? t('bots.employeeSettings.working', 'Working')
              : now.needsYou > 0
                ? t('bots.employeeSettings.waiting', 'Waiting for you')
                : outsideHours
                  ? t('bots.employeeSettings.resting', 'Outside working hours')
                  : t('bots.employeeSettings.available', 'Available for work')
  return (
    <SettingsInsetGroup>
      <div className="space-y-3 p-3" data-bot-work-status>
        <div className="flex items-start gap-2.5">
          <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium" role="status">
              {t('bots.employeeSettings.status', 'Work status · {{status}}', { status })}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {periods
                ? t('bots.workHours.summary', '{{count}} periods · {{zone}}', {
                    count: periods,
                    zone:
                      work?.workingHours.timeZone ??
                      bot.workHours?.timeZone ??
                      t('bots.workHours.hostTimeZone', 'Computer time')
                  })
                : t('bots.workHours.always', 'Available all day')}
            </p>
          </div>
        </div>
        {failed && !offline ? (
          <Button variant="outline" size="sm" onClick={read.retry}>
            {t('bots.employeeSettings.retry', 'Retry status')}
          </Button>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {supported ? (
            <Button
              variant="outline"
              size="sm"
              disabled={
                offline || starting || looking || bot.paused || invalid || !botLookAround(bot).on
              }
              onClick={() => {
                setStarting(true)
                void lookNow(bot).finally(() => setStarting(false))
              }}
            >
              <Eye />
              {starting || looking
                ? t('settings.bots.lookAround.looking', 'Looking…')
                : t('bots.employeeSettings.lookNow', 'Look around now')}
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            disabled={offline || saving || (bot.paused && invalid)}
            onClick={() => {
              setSaving(true)
              void update({ paused: !bot.paused }).finally(() => setSaving(false))
            }}
          >
            {bot.paused ? <Play /> : <Pause />}
            {bot.paused
              ? t('bots.employeeSettings.resume', 'Resume work')
              : t('bots.employeeSettings.pause', 'Pause work')}
          </Button>
          {supported ? (
            <Button
              variant="outline"
              size="sm"
              data-settings-page="duty"
              onClick={() => open('duty')}
            >
              {t('bots.employeeSettings.duty', 'Duty and initiatives')}
            </Button>
          ) : null}
          <BotWorkHoursRow bot={bot} update={update} button />
        </div>
        {outsideHours && !bot.paused ? (
          <p className="text-xs text-muted-foreground">
            {t(
              'bots.employeeSettings.restingHint',
              'Background work waits for working hours. Work already running can finish.'
            )}
          </p>
        ) : null}
      </div>
    </SettingsInsetGroup>
  )
}
