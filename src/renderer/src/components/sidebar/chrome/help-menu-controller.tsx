import React, { useState } from 'react'
import { Keyboard, RotateCw } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { useMountedRef } from '@/hooks/useMountedRef'
import { useTranslate } from '@/i18n/use-translate'

export type HelpMenuController = { items: React.ReactNode }

export function useHelpMenuController(): HelpMenuController {
  const t = useTranslate()
  const [restarting, setRestarting] = useState(false)
  const mountedRef = useMountedRef()

  const restart = (): void => {
    if (restarting) {
      return
    }
    setRestarting(true)
    toast.info(t('dravion.product.restarting', 'Restarting Tavro…'))
    void window.api.app.restart().catch((error) => {
      if (mountedRef.current) {
        setRestarting(false)
        toast.error(t('dravion.product.restartFailed', "Couldn't restart Tavro."), {
          description: error instanceof Error ? error.message : undefined
        })
      }
    })
  }

  return {
    items: (
      <>
        <DropdownMenuItem
          onSelect={() => {
            const store = useAppStore.getState()
            store.openSettingsTarget({ pane: 'shortcuts', repoId: null })
            store.openSettingsPage()
          }}
        >
          <Keyboard className="size-3.5" />
          {t('auto.components.sidebar.SidebarSettingsHelpMenu.e565171a7c', 'Keyboard Shortcuts')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={restart} disabled={restarting}>
          <RotateCw className="size-3.5" />
          {t('dravion.product.restart', 'Restart Tavro')}
        </DropdownMenuItem>
      </>
    )
  }
}
