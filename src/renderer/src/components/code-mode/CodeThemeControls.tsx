import { useRef } from 'react'
import { Blocks, ChevronDown, Palette } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import type { CodeServerCommand } from '../../../../shared/code-workbench/code-server-api'

export function CodeThemeControls({
  ready,
  command
}: {
  ready: boolean
  command: (command: CodeServerCommand) => void
}): React.JSX.Element {
  const t = useTranslate()
  const pendingCommand = useRef<CodeServerCommand | null>(null)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="titlebar" size="toolbar" disabled={!ready} data-code-theme-controls="">
          <Palette className="size-4" />
          {t('codeMode.theme', 'Theme')}
          <ChevronDown className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        onCloseAutoFocus={(event) => {
          const next = pendingCommand.current
          pendingCommand.current = null
          if (next && ready) {
            // Close the host menu before the native workbench takes keyboard focus.
            event.preventDefault()
            command(next)
          }
        }}
      >
        <DropdownMenuItem
          disabled={!ready}
          onSelect={() => {
            pendingCommand.current = { kind: 'selectTheme' }
          }}
        >
          <Palette className="size-4" />
          {t('codeMode.chooseTheme', 'Choose color theme…')}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={!ready}
          onSelect={() => {
            pendingCommand.current = { kind: 'browseThemeExtensions' }
          }}
        >
          <Blocks className="size-4" />
          {t('codeMode.browseThemeExtensions', 'Browse theme extensions…')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
