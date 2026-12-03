import { useCallback, useEffect, type RefObject } from 'react'
import {
  CODE_WORKBENCH_CHANNEL,
  isWorkbenchEnvelope,
  isWorkbenchRequest,
  type WorkbenchMessage,
  type WorkbenchChange
} from '../../../../shared/code-workbench/workbench-protocol'
import { getWorkbenchMessageOrigins } from '../../../../shared/code-workbench/workbench-message-origin'
import { useCodeProjectChanges } from './use-code-project-changes'
import { executeProjectRequest, projectRequestError } from './project-runtime-operations'
import { openCodeFolder, useCodeMode, type CodeProjectSession } from './code-project-session'

export function postToWorkbench(
  frame: HTMLIFrameElement | null,
  session: string,
  message: WorkbenchMessage
): void {
  frame?.contentWindow?.postMessage(
    { channel: CODE_WORKBENCH_CHANNEL, session, message },
    getWorkbenchMessageOrigins(location).targetOrigin
  )
}

export function useCodeWorkbenchBridge(
  frameRef: RefObject<HTMLIFrameElement | null>,
  session: CodeProjectSession
): void {
  const sessionId = session.id
  const visible = useCodeMode((state) => state.visible)
  const ready = useCodeMode((state) => state.ready)
  useEffect(() => {
    if (!visible || !ready) {
      return
    }
    const refresh = (): void => postToWorkbench(frameRef.current, sessionId, { type: 'refresh' })
    const onVisibility = (): void => {
      if (document.visibilityState === 'visible') {
        refresh()
      }
    }
    refresh()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [visible, ready, frameRef, sessionId])
  const sendChanges = useCallback(
    (changes: WorkbenchChange[], resync: boolean) => {
      postToWorkbench(frameRef.current, sessionId, { type: 'changes', changes, resync })
    },
    [frameRef, sessionId]
  )
  useCodeProjectChanges(session, sendChanges)
  useEffect(() => {
    let disposed = false
    const { receiveOrigin } = getWorkbenchMessageOrigins(location)
    const inflight = new Map<number, AbortController>()
    const send = (message: WorkbenchMessage): void =>
      postToWorkbench(frameRef.current, session.id, message)
    const receive = (event: MessageEvent): void => {
      if (
        event.source !== frameRef.current?.contentWindow ||
        event.origin !== receiveOrigin ||
        !isWorkbenchEnvelope(event.data, session.id)
      ) {
        return
      }
      const message = event.data.message
      switch (message.type) {
        case 'hello':
          send({
            type: 'init',
            project: {
              name: session.name,
              dark: document.documentElement.classList.contains('dark')
            }
          })
          return
        case 'ready':
          useCodeMode.setState({ ready: true })
          return
        case 'openFolder':
          void openCodeFolder()
          return
        case 'dirty':
          if (Number.isSafeInteger(message.count) && message.count >= 0) {
            useCodeMode.setState({ dirtyCount: message.count, dirtyFiles: [] })
          }
          return
        case 'error':
          if (typeof message.message === 'string') {
            useCodeMode.setState({ error: message.message })
          }
          return
        case 'cancel':
          inflight.get(message.id)?.abort()
          return
        case 'request':
          break
        case 'changes':
        case 'failure':
        case 'init':
        case 'openFile':
        case 'refresh':
        case 'response':
        case 'theme':
        case 'toggleSidebar':
        default:
          return
      }
      if (!isWorkbenchRequest(message) || inflight.has(message.id)) {
        return
      }
      const controller = new AbortController()
      inflight.set(message.id, controller)
      void executeProjectRequest(session, message, controller.signal)
        .then(
          (result) => {
            if (!disposed) {
              send({ type: 'response', id: message.id, result })
            }
          },
          (error: unknown) => {
            if (!disposed) {
              send({ type: 'failure', id: message.id, error: projectRequestError(error) })
            }
          }
        )
        .finally(() => inflight.delete(message.id))
    }
    const theme = new MutationObserver(() =>
      send({ type: 'theme', dark: document.documentElement.classList.contains('dark') })
    )
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    window.addEventListener('message', receive)
    return () => {
      disposed = true
      window.removeEventListener('message', receive)
      theme.disconnect()
      for (const controller of inflight.values()) {
        controller.abort()
      }
    }
  }, [frameRef, session])
}
