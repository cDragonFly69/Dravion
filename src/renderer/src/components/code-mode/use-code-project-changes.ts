import { useEffect } from 'react'
import type { WorkbenchChange } from '../../../../shared/code-workbench/workbench-protocol'
import {
  normalizeRuntimePathForComparison,
  relativePathInsideRoot
} from '../../../../shared/file-access/cross-platform-path'
import { TAVRO_WORKTREE_FILE_CHANGE_EVENT } from '@/runtime/files/watching/worktree-file-change-event'
import { useExternalFileWatchConsumer } from '@/components/editor/external-changes/watching/source-control-watch-consumers'
import { useCodeMode, type CodeProjectSession } from './code-project-session'

export function useCodeProjectChanges(
  session: CodeProjectSession,
  onChanges?: (changes: WorkbenchChange[], resync: boolean) => void
): void {
  const runtimeEnvironmentId =
    session.context.target.kind === 'environment' ? session.context.target.environmentId : null
  useExternalFileWatchConsumer(`code:${session.id}`, {
    worktreeId: session.worktreeId,
    worktreePath: session.root,
    connectionId: session.context.connectionId,
    runtimeEnvironmentId
  })
  useEffect(() => {
    const onChange = (event: WindowEventMap[typeof TAVRO_WORKTREE_FILE_CHANGE_EVENT]): void => {
      const { payload, runtimeEnvironmentId: owner } = event.detail
      if (
        useCodeMode.getState().session?.id !== session.id ||
        owner !== runtimeEnvironmentId ||
        payload.connectionId !== session.context.connectionId ||
        normalizeRuntimePathForComparison(payload.worktreePath) !==
          normalizeRuntimePathForComparison(session.root)
      ) {
        return
      }
      const changes: WorkbenchChange[] = []
      for (const change of payload.events) {
        if (change.kind === 'overflow') {
          continue
        }
        const path = relativePathInsideRoot(session.root, change.absolutePath)
        if (path === null) {
          continue
        }
        if (change.kind === 'rename' && change.oldAbsolutePath) {
          const previous = relativePathInsideRoot(session.root, change.oldAbsolutePath)
          if (previous !== null) {
            changes.push({ path: previous, kind: 'delete' })
          }
        }
        changes.push({ path, kind: change.kind === 'rename' ? 'create' : change.kind })
        if (!change.isDirectory && path) {
          useCodeMode.setState({ latestPath: path })
        }
      }
      onChanges?.(
        changes,
        !!payload.resync || payload.events.some((change) => change.kind === 'overflow')
      )
    }
    window.addEventListener(TAVRO_WORKTREE_FILE_CHANGE_EVENT, onChange)
    return () => window.removeEventListener(TAVRO_WORKTREE_FILE_CHANGE_EVENT, onChange)
  }, [session, runtimeEnvironmentId, onChanges])
}
