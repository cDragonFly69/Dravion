import { useEffect, type RefObject } from 'react'
import {
  CODE_WORKBENCH_THEME_CHANNEL,
  parseCodeWorkbenchTheme,
  type CodeWorkbenchTheme
} from '../../../../shared/code-workbench/code-workbench-theme'
import { useCodeMode } from './code-project-session'

export function useActiveCodeWorkbenchTheme(): CodeWorkbenchTheme | null {
  return useCodeMode((state) =>
    state.visible &&
    state.session?.executionHostId === 'local' &&
    state.session.id === state.theme?.sessionId
      ? state.theme.colors
      : null
  )
}

export function useCodeWorkbenchTheme(
  frame: RefObject<HTMLIFrameElement | null>,
  sessionId: string,
  url: string | null
): void {
  useEffect(() => {
    if (!url) {
      return
    }
    const origin = new URL(url, location.href).origin
    const receive = (event: MessageEvent): void => {
      if (
        event.source !== frame.current?.contentWindow ||
        event.origin !== origin ||
        event.data?.channel !== CODE_WORKBENCH_THEME_CHANNEL ||
        event.data?.sessionId !== sessionId ||
        useCodeMode.getState().session?.id !== sessionId
      ) {
        return
      }
      const colors = parseCodeWorkbenchTheme(event.data.theme)
      if (colors) {
        useCodeMode.setState({ theme: { sessionId, colors } })
      }
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [frame, sessionId, url])
}
