export function codeServerFrameName(sessionId: string): string {
  return `dravion-code-${sessionId}`
}

export type CodeServerOpenRequest = {
  sessionId: string
  worktreeId: string
  root: string
  executionHostId: string
  dark: boolean
}

export type CodeServerSession = {
  sessionId: string
  root: string
  url: string
  runtimeVersion: string
}

export type CodeServerState = {
  sessionId: string
  root: string
  phase: 'starting' | 'ready' | 'unresponsive' | 'stopped' | 'failed'
  dirtyCount: number | null
  /** Display-only labels, capped at ten; absent with older bridges or unknown state. */
  dirtyFiles?: string[]
  error?: string
}

export type CodeServerCommand =
  | { kind: 'toggleSidebar' }
  | { kind: 'showConversations' }
  | { kind: 'refresh' }
  | { kind: 'openFile'; path: string }
  | { kind: 'selectTheme' }
  | { kind: 'browseThemeExtensions' }
  | { kind: 'saveAll' }
  | { kind: 'settleAutoSave' }
  | { kind: 'assertClean' }

export type CodeServerApi = {
  open: (input: CodeServerOpenRequest) => Promise<CodeServerSession>
  recover: (sessionId: string) => Promise<CodeServerSession>
  command: (sessionId: string, command: CodeServerCommand) => Promise<CodeServerState>
  close: (sessionId: string) => Promise<void>
  onStateChanged: (listener: (state: CodeServerState) => void) => () => void
  onOpenFolderRequested: (
    listener: (request: { sessionId: string; path: string }) => void
  ) => () => void
}
