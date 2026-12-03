import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { MessageSquare, X } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { activateCodeWorkspace, useCodeMode, type CodeProjectSession } from './code-project-session'
import { isCodeConversationWorkspaceActive } from './code-conversation-dock'
import { codeConversationRestoreTabIds } from './code-conversation-ownership'
import type { CodeConversationSlot } from '../../../../shared/code-workbench/code-conversation-slot'
import { useActiveCodeWorkbenchTheme } from './use-code-workbench-theme'

export function CodeConversationPanel({
  session,
  slot
}: {
  session: CodeProjectSession
  slot?: CodeConversationSlot | null
}): React.JSX.Element {
  const t = useTranslate()
  const target = useRef<HTMLDivElement>(null)
  const active = useAppStore((state) => isCodeConversationWorkspaceActive(state, session))
  const ownerStatus = useAppStore((state) => {
    const replacements = codeConversationRestoreTabIds(state, session)
    return replacements === null
      ? 'unavailable'
      : replacements.length > 0
        ? 'restorable'
        : 'current'
  })
  const codeModeVisible = useCodeMode((state) => state.visible)
  const editorRatio = useCodeMode((state) => state.editorRatio)
  const open = useCodeMode((state) => state.conversationsOpen)
  const embedded = session.executionHostId === 'local'
  const theme = useActiveCodeWorkbenchTheme()
  const style: CSSProperties & Record<`--${string}`, string | undefined> = embedded
    ? {
        position: 'absolute',
        left: slot?.x ?? 0,
        top: slot?.y ?? 0,
        width: slot?.width ?? 0,
        height: slot?.height ?? 0,
        // Descendant `visibility: visible` overrides CodeModeHost's `visibility: hidden` when leaving Code mode.
        visibility: codeModeVisible && slot?.visible ? 'visible' : 'hidden',
        pointerEvents: !codeModeVisible || slot?.resizing ? 'none' : undefined,
        '--background': theme?.tokens['--sidebar'],
        '--tab-bar': theme?.tokens['--sidebar'],
        '--left-titlebar-overhang': '0px'
      }
    : { flex: `${1 - editorRatio} 1 0%`, display: open ? undefined : 'none' }
  useLayoutEffect(() => {
    const element = target.current
    if (!element) {
      return
    }
    const nextVisible = embedded ? !!slot?.visible : open
    const existing = useCodeMode.getState().conversationDock
    if (
      existing?.sessionId !== session.id ||
      existing.element !== element ||
      existing.visible !== nextVisible
    ) {
      useCodeMode.setState({
        conversationDock: {
          sessionId: session.id,
          element,
          visible: nextVisible
        }
      })
    }
    return () => {
      if (useCodeMode.getState().conversationDock?.element === element) {
        useCodeMode.setState({ conversationDock: null })
      }
    }
  }, [session.id, embedded, slot?.visible, open])
  const returnToProject = (): void => {
    try {
      activateCodeWorkspace(session)
      const state = useAppStore.getState()
      const replacements = codeConversationRestoreTabIds(state, session)
      if (replacements === null) {
        useCodeMode.setState({ visible: false })
        return
      }
      const focusedGroup = state.activeGroupIdByWorktree[session.worktreeId]
      for (const tabId of replacements) {
        state.activateTab(tabId, { worktreeId: session.worktreeId, preservePreview: true })
      }
      if (replacements.length > 0 && focusedGroup) {
        state.focusGroup(session.worktreeId, focusedGroup)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error))
    }
  }
  return (
    <aside
      data-code-conversations=""
      aria-label={t('codeMode.conversations', 'Agent conversations')}
      data-code-native-slot={embedded ? '' : undefined}
      inert={embedded && (!codeModeVisible || slot?.resizing)}
      className="flex min-h-0 min-w-0 flex-col overflow-hidden border-l border-border/60 bg-background"
      style={style}
    >
      {!embedded ? (
        <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border px-3">
          <MessageSquare className="size-4 shrink-0" />
          <span className="flex-1 truncate text-sm font-medium">
            {t('codeMode.conversations', 'Agent conversations')}
          </span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={t('codeMode.hideConversations', 'Hide conversations')}
                onClick={() => useCodeMode.setState({ conversationsOpen: false })}
              >
                <X className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t('codeMode.hideConversations', 'Hide conversations')}</TooltipContent>
          </Tooltip>
        </div>
      ) : null}
      <div
        ref={target}
        className="relative flex min-h-0 flex-1 flex-col"
        data-code-conversation-target=""
        // Docked tabs have their own header, outside the main window's left controls.
        style={{ '--left-titlebar-overhang': '0px' } as React.CSSProperties}
      >
        {!active ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-4 text-sm text-muted-foreground">
            <p>
              {ownerStatus === 'current'
                ? t(
                    'codeMode.conversationProjectChanged',
                    'The active conversation belongs to another workspace.'
                  )
                : t(
                    'codeMode.conversationHostChanged',
                    'A visible conversation belongs to another host. Choose conversations on the same host as this Code project.'
                  )}
            </p>
            <Button
              variant="outline"
              onClick={
                ownerStatus === 'unavailable'
                  ? () => useCodeMode.setState({ visible: false })
                  : returnToProject
              }
            >
              {ownerStatus === 'unavailable'
                ? t('codeMode.returnToConversations', 'Return to Tavro to choose conversations')
                : t('codeMode.returnToProject', 'Show this project’s conversations')}
            </Button>
          </div>
        ) : null}
      </div>
    </aside>
  )
}
