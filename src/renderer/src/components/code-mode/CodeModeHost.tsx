import { useEffect, useRef, useState, type RefObject } from 'react'
import {
  FileCode2,
  FolderOpen,
  GitBranch,
  LoaderCircle,
  MessageSquare,
  RefreshCw,
  SaveAll
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { TitlebarLeftControls } from '@/app-shell/chrome/TitlebarLeftControls'
import type { AppChromeLayout } from '@/app-shell/chrome/use-app-chrome-layout'
import { useAppStore } from '@/store'
import { selectKnownWorktreeById } from '@/store/workspaces/selection/known-worktree-selection'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { branchRefLabel } from '../../../../shared/git/refs/branch-ref-label'
import { postToWorkbench, useCodeWorkbenchBridge } from './use-code-workbench-bridge'
import { useCodeServerBridge } from './use-code-server-bridge'
import { useCodeWorkbenchTheme } from './use-code-workbench-theme'
import { useCodeConversationSlot } from './use-code-conversation-slot'
import type { CodeConversationSlot } from '../../../../shared/code-workbench/code-conversation-slot'
import { useCodeProjectGuards } from './use-code-project-guards'
import { CodeThemeControls } from './CodeThemeControls'
import { CodeConversationPanel } from './CodeConversationPanel'
import { describeCodeDrafts } from './code-draft-feedback'
import { ResizeHandle } from '@/components/pane-resize/PaneSplitResizeHandle'
import {
  codeServerFrameName,
  type CodeServerCommand
} from '../../../../shared/code-workbench/code-server-api'
import {
  useCodeMode,
  retryCodeProject,
  openCodeFolder,
  openCurrentCodeProject,
  type CodeProjectSession
} from './code-project-session'

function CodeProjectFrame({
  session,
  layout,
  frame,
  url,
  command,
  recover,
  conversationSlot
}: {
  session: CodeProjectSession
  layout: AppChromeLayout
  frame: RefObject<HTMLIFrameElement | null>
  url: string | null
  command: (command: CodeServerCommand) => void
  recover?: () => Promise<void>
  conversationSlot?: CodeConversationSlot | null
}): React.JSX.Element {
  const t = useTranslate()
  const visible = useCodeMode((state) => state.visible)
  const ready = useCodeMode((state) => state.ready)
  const dirtyCount = useCodeMode((state) => state.dirtyCount)
  const dirtyFiles = useCodeMode((state) => state.dirtyFiles)
  const error = useCodeMode((state) => state.error)
  const latestPath = useCodeMode((state) => state.latestPath)
  const openingFolder = useCodeMode((state) => state.openingFolder)
  const switchingProject = useCodeMode((state) => state.switchingProject)
  const commandsDisabled = !ready || switchingProject
  const phase = useCodeMode((state) => state.phase)
  const conversationsOpen = useCodeMode((state) => state.conversationsOpen)
  const editorRatio = useCodeMode((state) => state.editorRatio)
  const [resizing, setResizing] = useState(false)
  const embedded = session.executionHostId === 'local'
  const confirmRecovery = useCodeProjectGuards(session, url, recover)
  const branch = useAppStore(
    (state) => selectKnownWorktreeById(state, session.worktreeId, session.executionHostId)?.branch
  )
  useEffect(() => {
    window.api.ui.setCodeWorkbenchActive(visible)
    return () => window.api.ui.setCodeWorkbenchActive(false)
  }, [visible])
  return (
    <section
      data-code-mode=""
      className="absolute inset-0 z-20 flex min-h-0 flex-col bg-background"
      inert={!visible}
      aria-hidden={!visible || undefined}
      style={{
        visibility: visible ? 'visible' : 'hidden',
        pointerEvents: visible ? undefined : 'none'
      }}
      aria-label={t('codeMode.title', 'Code mode')}
    >
      <div className="titlebar shrink-0 gap-2 border-b border-border pr-(--window-controls-width)">
        <TitlebarLeftControls
          layout={layout}
          codeSidebar={{
            onToggle: () => command({ kind: 'toggleSidebar' }),
            disabled: commandsDisabled
          }}
        />
        <span className="h-4 w-px bg-border" />
        <Button
          variant="ghost"
          size="toolbar"
          className="shrink-0"
          disabled={openingFolder || switchingProject}
          onClick={() => void openCodeFolder()}
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <FolderOpen className="size-4" />
          {t('codeMode.openFolder', 'Open folder…')}
        </Button>
        {session.source === 'folder' ? (
          <Button
            variant="ghost"
            size="xs"
            className="h-7 shrink-0"
            disabled={openingFolder || switchingProject}
            onClick={openCurrentCodeProject}
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            {t('codeMode.currentWorkspace', 'Current workspace')}
          </Button>
        ) : null}
        <Tooltip>
          <TooltipTrigger asChild>
            <span
              data-code-project-root=""
              className="min-w-0 max-w-64 truncate font-mono text-xs text-muted-foreground"
            >
              {session.root}
            </span>
          </TooltipTrigger>
          <TooltipContent>{session.root}</TooltipContent>
        </Tooltip>
        {branch ? (
          <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
            <GitBranch className="size-3.5 shrink-0" />
            <span className="max-w-48 truncate">{branchRefLabel(branch)}</span>
          </span>
        ) : null}
        <span className="shrink-0 text-xs text-muted-foreground">
          {session.executionHostId === 'local'
            ? t('codeMode.localHost', 'Local')
            : session.executionHostId}
        </span>
        {dirtyCount !== null && dirtyCount > 0 ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="max-w-48 truncate text-sm text-muted-foreground">
                {t('codeMode.unsaved', 'Unsaved: {{total}}', { total: dirtyCount })}
                {dirtyFiles[0] ? ` · ${dirtyFiles[0]}` : ''}
              </span>
            </TooltipTrigger>
            <TooltipContent className="whitespace-pre-line break-all">
              {describeCodeDrafts({ dirtyCount, dirtyFiles }, t)}
            </TooltipContent>
          </Tooltip>
        ) : null}
        <div
          className="ml-auto flex min-w-0 items-center gap-2"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          {embedded && dirtyCount !== null && dirtyCount > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={commandsDisabled}
              onClick={() => command({ kind: 'saveAll' })}
            >
              <SaveAll className="size-4" />
              {t('codeMode.saveAll', 'Save all')}
            </Button>
          ) : null}
          {latestPath ? (
            <Button
              variant="ghost-muted"
              size="xs"
              className="h-8 max-w-48"
              title={latestPath}
              disabled={commandsDisabled}
              onClick={() => command({ kind: 'openFile', path: latestPath })}
            >
              <FileCode2 className="size-3.5" />
              <span className="truncate">
                {t('codeMode.latestChange', 'Latest change · {{path}}', { path: latestPath })}
              </span>
            </Button>
          ) : null}
          {session.executionHostId === 'local' ? (
            <CodeThemeControls ready={!commandsDisabled} command={command} />
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            aria-pressed={embedded ? !!conversationSlot?.visible : conversationsOpen}
            disabled={embedded && commandsDisabled}
            onClick={() =>
              embedded
                ? command({ kind: 'showConversations' })
                : useCodeMode.setState({ conversationsOpen: !conversationsOpen })
            }
          >
            <MessageSquare className="size-4" />
            {t('codeMode.conversations', 'Agent conversations')}
          </Button>
          <Button
            variant="ghost"
            size="xs"
            className="mr-3 h-7"
            disabled={commandsDisabled}
            onClick={() => command({ kind: 'refresh' })}
          >
            <RefreshCw className="size-3.5" />
            {t('codeMode.refresh', 'Refresh')}
          </Button>
        </div>
      </div>
      {session.executionHostId !== 'local' ? (
        <div className="border-b border-border px-4 py-2 text-xs text-muted-foreground">
          {t(
            'codeMode.remoteFilesOnly',
            'Remote file editing. The full terminal, extensions and debugger are available for local projects.'
          )}
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 border-b border-border bg-muted px-4 py-2 text-xs text-destructive"
        >
          <span>
            {phase === 'unresponsive'
              ? t(
                  'codeMode.bridgeUnavailable',
                  'Tavro’s internal editor connection is unavailable. Save status is unknown; no account or network setup is needed. The editor will reconnect automatically. If this persists, restart Code.'
                )
              : error}
          </span>
          {(phase === 'failed' || phase === 'unresponsive') && recover ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={switchingProject}
              onClick={() => void confirmRecovery()}
            >
              {t('codeMode.recover', 'Restart Code')}
            </Button>
          ) : !ready && dirtyCount === 0 ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={switchingProject}
              onClick={() => void retryCodeProject()}
            >
              {t('codeMode.retry', 'Retry')}
            </Button>
          ) : null}
        </div>
      ) : null}
      <div className="relative flex min-h-0 flex-1 overflow-hidden" inert={switchingProject}>
        <div
          className="relative min-h-0 min-w-0"
          style={{
            flex: !embedded && conversationsOpen ? `${editorRatio} 1 0%` : '1 1 0%',
            pointerEvents: resizing ? 'none' : undefined
          }}
        >
          {url ? (
            <iframe
              ref={frame}
              name={codeServerFrameName(session.id)}
              title={t('codeMode.frameTitle', 'Tavro Code workbench')}
              className="h-full w-full border-0"
              src={url}
              allow="clipboard-read; clipboard-write"
              sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-modals"
            />
          ) : null}
          {switchingProject || (!ready && !error) ? (
            <div
              role="status"
              className="absolute inset-0 flex items-center justify-center gap-2 bg-background text-sm text-muted-foreground"
            >
              <LoaderCircle className="size-4 animate-spin" />
              {t('codeMode.opening', 'Opening {{project}}…', { project: session.name })}
            </div>
          ) : null}
        </div>
        {!embedded && conversationsOpen ? (
          <ResizeHandle
            direction="horizontal"
            thin
            onResizeStart={() => setResizing(true)}
            onResizeEnd={() => setResizing(false)}
            onRatioChange={(ratio) => useCodeMode.setState({ editorRatio: ratio })}
          />
        ) : null}
        <CodeConversationPanel session={session} slot={conversationSlot} />
      </div>
    </section>
  )
}

function LocalCodeProjectFrame(props: {
  session: CodeProjectSession
  layout: AppChromeLayout
}): React.JSX.Element {
  const frame = useRef<HTMLIFrameElement>(null)
  const { url, command, recover } = useCodeServerBridge(props.session)
  useCodeWorkbenchTheme(frame, props.session.id, url)
  const conversationSlot = useCodeConversationSlot(frame, props.session.id, url)
  return (
    <CodeProjectFrame
      {...props}
      frame={frame}
      url={url}
      command={command}
      recover={recover}
      conversationSlot={conversationSlot}
    />
  )
}

function RemoteCodeProjectFrame(props: {
  session: CodeProjectSession
  layout: AppChromeLayout
}): React.JSX.Element {
  const frame = useRef<HTMLIFrameElement>(null)
  useCodeWorkbenchBridge(frame, props.session)
  return (
    <CodeProjectFrame
      {...props}
      frame={frame}
      url={`./code-workbench/index.html#session=${encodeURIComponent(props.session.id)}`}
      command={(value) => {
        if (
          value.kind === 'saveAll' ||
          value.kind === 'settleAutoSave' ||
          value.kind === 'assertClean' ||
          value.kind === 'selectTheme' ||
          value.kind === 'showConversations' ||
          value.kind === 'browseThemeExtensions'
        ) {
          return
        }
        const message =
          value.kind === 'openFile' ? { type: value.kind, path: value.path } : { type: value.kind }
        postToWorkbench(frame.current, props.session.id, message)
      }}
    />
  )
}

export default function CodeModeHost({
  layout
}: {
  layout: AppChromeLayout
}): React.JSX.Element | null {
  const session = useCodeMode((state) => state.session)
  if (!session) {
    return null
  }
  return session.executionHostId === 'local' ? (
    <LocalCodeProjectFrame key={session.id} session={session} layout={layout} />
  ) : (
    <RemoteCodeProjectFrame key={session.id} session={session} layout={layout} />
  )
}
