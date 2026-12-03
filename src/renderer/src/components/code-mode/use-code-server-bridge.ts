import { useCallback, useEffect, useState } from 'react'
import { translate } from '@/i18n/i18n'
import type { CodeServerCommand } from '../../../../shared/code-workbench/code-server-api'
import { openCodeFolder, useCodeMode, type CodeProjectSession } from './code-project-session'
import { useCodeProjectChanges } from './use-code-project-changes'

async function recoverCodeSession(sessionId: string, setUrl: (url: string) => void): Promise<void> {
  const api = window.api.codeServer
  if (!api || useCodeMode.getState().switchingProject) {
    return
  }
  useCodeMode.setState({ switchingProject: true, error: null, ready: false })
  try {
    const opened = await api.recover(sessionId)
    if (useCodeMode.getState().session?.id === sessionId) {
      setUrl(opened.url)
    }
  } catch (error) {
    if (useCodeMode.getState().session?.id === sessionId) {
      useCodeMode.setState({ error: error instanceof Error ? error.message : String(error) })
    }
  } finally {
    if (useCodeMode.getState().session?.id === sessionId) {
      useCodeMode.setState({ switchingProject: false })
    }
  }
}

export function useCodeServerBridge(session: CodeProjectSession): {
  url: string | null
  command: (command: CodeServerCommand) => void
  recover: () => Promise<void>
} {
  const [url, setUrl] = useState<string | null>(null)
  const { id: sessionId, worktreeId, root, executionHostId, assertCurrent } = session
  useCodeProjectChanges(session)
  const recover = useCallback(() => recoverCodeSession(sessionId, setUrl), [sessionId])
  const command = useCallback(
    (value: CodeServerCommand): void => {
      const api = window.api.codeServer
      if (!api) {
        return
      }
      void api.command(sessionId, value).catch((error: unknown) => {
        if (useCodeMode.getState().session?.id === sessionId) {
          useCodeMode.setState({ error: error instanceof Error ? error.message : String(error) })
        }
      })
    },
    [sessionId]
  )
  useEffect(() => {
    const api = window.api.codeServer
    if (!api) {
      useCodeMode.setState({
        dirtyCount: 0,
        dirtyFiles: [],
        error: translate(
          'codeMode.desktopRequired',
          'The full Code workbench requires the desktop app.'
        )
      })
      return
    }
    let disposed = false
    let requested = false
    const stop = api.onStateChanged((state) => {
      if (disposed || state.sessionId !== sessionId) {
        return
      }
      useCodeMode.setState({
        ready: state.phase === 'ready',
        phase: state.phase,
        dirtyCount: state.dirtyCount,
        dirtyFiles: state.dirtyCount === null ? [] : (state.dirtyFiles ?? []),
        error: state.error ?? null
      })
    })
    const stopFolderRequests = api.onOpenFolderRequested((request) => {
      if (!disposed && request.sessionId === sessionId) {
        void openCodeFolder(request.path)
      }
    })
    void Promise.resolve()
      .then(() => {
        if (disposed) {
          return null
        }
        assertCurrent()
        requested = true
        return api.open({
          sessionId,
          worktreeId,
          root,
          executionHostId,
          dark: document.documentElement.classList.contains('dark')
        })
      })
      .then((opened) => {
        if (!disposed && opened) {
          setUrl(opened.url)
        }
      })
      .catch((error: unknown) => {
        if (!disposed) {
          useCodeMode.setState({
            ready: false,
            // Main is authoritative: a rejected open can still have an existing draft owner.
            error: error instanceof Error ? error.message : String(error)
          })
        }
      })
    return () => {
      disposed = true
      stop()
      stopFolderRequests()
      if (requested) {
        void api.close(sessionId).catch((error: unknown) => {
          console.error('Could not retire Code workbench:', error)
        })
      }
    }
  }, [sessionId, root, worktreeId, executionHostId, assertCurrent])
  return { url, command, recover }
}
