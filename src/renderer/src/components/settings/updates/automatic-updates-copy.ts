import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'

export function getAutomaticUpdatesSettingCopy(t: Translate = translate) {
  return {
    title: t('settings.automaticUpdates.title', 'Automatic updates'),
    description: t(
      'settings.automaticUpdates.description',
      'On supported desktop installs, Tavro downloads eligible updates on its regular check schedule. It waits for running agents and terminals to finish before restarting to install an update.'
    )
  }
}
