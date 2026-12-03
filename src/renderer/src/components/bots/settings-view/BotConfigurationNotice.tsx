import { useTranslate } from '@/i18n/use-translate'
import type { Bot } from '../../../../../shared/bot-types'
import { botNeedsConfiguration } from '../../../../../shared/bots/bot-configuration'

export function BotConfigurationNotice({ bot }: { bot: Bot }): React.JSX.Element | null {
  const t = useTranslate()
  return botNeedsConfiguration(bot) ? (
    <p role="alert" className="text-sm text-destructive">
      {t(
        'bots.configurationRepair',
        'This bot is paused because its model selection or working hours could not be read. Save those settings again, then enable the bot.'
      )}
    </p>
  ) : null
}
