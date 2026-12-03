import { useContext } from 'react'
import { FolderOpen } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { openBotHome } from '@/lib/bot-catalog'
import { useAppStore } from '@/store'
import type { Bot } from '../../../../../shared/bot-types'
import { SettingsControlsOffContext, SettingsInsetGroup } from './BotSettingsRows'

export function BotLibraryFiles({
  bot,
  available
}: {
  bot: Bot
  available: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const controlsOff = useContext(SettingsControlsOffContext)
  const openFiles = (): void => {
    if (!openBotHome(bot)) {
      toast.error(
        t('bots.settingsView.openFileFailed', 'Couldn’t open {{name}}’s folder.', {
          name: bot.name
        })
      )
      return
    }
    const store = useAppStore.getState()
    store.closeSettingsPage()
    store.showRightSidebarFiles()
  }
  return (
    <SettingsInsetGroup>
      <div className="space-y-2 p-3">
        <p className="text-xs text-muted-foreground">
          {t(
            'bots.employeeSettings.libraryDescription',
            'Files, memory and skills in this bot’s workspace.'
          )}
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={controlsOff || !available}
          onClick={openFiles}
        >
          <FolderOpen />
          {t('bots.employeeSettings.files', 'Open bot files')}
        </Button>
      </div>
    </SettingsInsetGroup>
  )
}
