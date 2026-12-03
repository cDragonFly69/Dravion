import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from '../../../../shared/errors/error-message'
import {
  projectContextScopeKey,
  type ProjectContextEntry,
  type ProjectContextSnapshot
} from '../../../../shared/project-context/project-context-contract'
import {
  listProjectContext,
  reviewProjectContextEntry,
  setProjectContextEnabled,
  type ProjectContextReviewAction
} from './project-context-client'
import { projectContextTargetKey, type ProjectContextTarget } from './project-context-target'

type ContextOperation = 'load' | 'enabled' | 'review'
type ContextState = {
  snapshot: ProjectContextSnapshot | null
  operation: ContextOperation | null
  error: string | null
}

export function useProjectContext(context: ProjectContextTarget) {
  const targetKey = projectContextTargetKey(context)
  const activeRequest = useRef<AbortController | null>(null)
  const latestSnapshot = useRef<ProjectContextSnapshot | null>(null)
  const [state, setState] = useState<ContextState>({
    snapshot: null,
    operation: 'load',
    error: null
  })

  const request = useCallback(
    async (
      operation: ContextOperation,
      run: (signal: AbortSignal) => Promise<ProjectContextSnapshot>
    ) => {
      if (activeRequest.current) {
        return
      }
      const controller = new AbortController()
      activeRequest.current = controller
      setState((current) => ({ ...current, operation, error: null }))
      return Promise.resolve()
        .then(() => run(controller.signal))
        .then((snapshot) => {
          if (controller.signal.aborted) {
            return
          }
          const previous = latestSnapshot.current
          if (
            previous &&
            projectContextScopeKey(previous.scope) !== projectContextScopeKey(snapshot.scope)
          ) {
            throw new Error('The project context scope changed. Close and reopen this panel.')
          }
          latestSnapshot.current = snapshot
          setState({ snapshot, operation: null, error: null })
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) {
            setState((current) => ({ ...current, operation: null, error: errorMessage(error) }))
          }
        })
        .finally(() => {
          if (activeRequest.current === controller) {
            activeRequest.current = null
          }
        })
    },
    []
  )

  const refresh = useCallback(
    () => request('load', (signal) => listProjectContext(context, signal)),
    [context, request]
  )

  useEffect(() => {
    latestSnapshot.current = null
    void refresh()
    return () => {
      activeRequest.current?.abort()
      activeRequest.current = null
    }
  }, [targetKey, refresh])

  const setEnabled = (enabled: boolean) => {
    const snapshot = latestSnapshot.current
    if (!snapshot || snapshot.enabled === enabled) {
      return
    }
    void request('enabled', (signal) =>
      setProjectContextEnabled(context, snapshot, enabled, signal)
    )
  }

  const review = (entry: ProjectContextEntry, action: ProjectContextReviewAction) => {
    void request('review', (signal) => reviewProjectContextEntry(context, entry, action, signal))
  }

  return { ...state, refresh, setEnabled, review }
}
