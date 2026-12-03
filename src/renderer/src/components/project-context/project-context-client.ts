import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { isAdmissibleAgentJournalRenderItem } from '../../../../shared/agent-session/journal/agent-session-journal-schemas'
import type { AgentJournalRenderItem } from '../../../../shared/agent-session/journal/agent-session-journal-types'
import {
  ProjectContextSnapshotSchema,
  type ProjectContextEntry,
  type ProjectContextSnapshot
} from '../../../../shared/project-context/project-context-contract'
import type { ProjectContextTarget } from './project-context-target'

export type ProjectContextReviewAction = 'exclude' | 'include' | 'confirm'

async function requestSnapshot(
  context: ProjectContextTarget,
  method: string,
  params: Record<string, unknown>,
  signal: AbortSignal
): Promise<ProjectContextSnapshot> {
  const value = await callRuntimeRpc(
    context.target,
    method,
    {
      ...params,
      repoId: context.repoId,
      at: 'local'
    },
    { signal }
  )
  const snapshot = ProjectContextSnapshotSchema.parse(value)
  if (snapshot.scope.repoId !== context.repoId) {
    throw new Error('The context response belongs to a different project registration.')
  }
  return snapshot
}

export function listProjectContext(context: ProjectContextTarget, signal: AbortSignal) {
  return requestSnapshot(context, 'projectContext.list', {}, signal)
}

export function setProjectContextEnabled(
  context: ProjectContextTarget,
  snapshot: ProjectContextSnapshot,
  enabled: boolean,
  signal: AbortSignal
) {
  return requestSnapshot(
    context,
    'projectContext.setEnabled',
    {
      enabled,
      expectedRevision: snapshot.revision
    },
    signal
  )
}

export function reviewProjectContextEntry(
  context: ProjectContextTarget,
  entry: ProjectContextEntry,
  action: ProjectContextReviewAction,
  signal: AbortSignal
) {
  return requestSnapshot(
    context,
    'projectContext.review',
    {
      entryId: entry.id,
      expectedRevision: entry.revision,
      action
    },
    signal
  )
}

export async function readProjectContextSource(
  context: ProjectContextTarget,
  entryId: string,
  itemId: string,
  signal: AbortSignal
): Promise<AgentJournalRenderItem | null> {
  const value = await callRuntimeRpc<unknown>(
    context.target,
    'projectContext.source',
    {
      repoId: context.repoId,
      at: 'local',
      entryId
    },
    { signal }
  )
  if (!value || typeof value !== 'object' || !('item' in value)) {
    throw new Error('The source response is missing its journal item.')
  }
  if (value.item === null) {
    return null
  }
  if (!isAdmissibleAgentJournalRenderItem(value.item) || value.item.itemId !== itemId) {
    throw new Error('The source response does not match the recorded journal item.')
  }
  return value.item
}
