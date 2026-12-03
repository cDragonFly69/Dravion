import { defineMethod, InvalidArgumentError, type RpcContext } from '../../core'
import { isAgentRpcCaller } from '../../callers/rpc-caller-identity'
import {
  ProjectContextTargetParams,
  ProjectContextEnabledParams,
  ProjectContextReviewParams,
  ProjectContextEntryParams,
  projectContextScopeKey
} from '../../../../../shared/project-context/project-context-contract'
import { requireInstalledStructuredHost } from '../structured-sessions/creation/structured-agent-session-gate'
import { shortenedAgentJournalItem } from '../../../../native-chat/agent-session-wire/publication/history/agent-session-item-wire-form'
import { JOURNAL_ITEM_DETAIL_MAX_BYTES } from '../../../../native-chat/agent-session-journal/journal-domain-item-wire'

export function assertProjectContextReviewer(caller: RpcContext['caller']): void {
  if (!caller || isAgentRpcCaller(caller)) {
    throw new InvalidArgumentError(
      'Review project context in Tavro. Agent callers cannot confirm, exclude, or enable sharing.'
    )
  }
}

export const PROJECT_CONTEXT_METHODS = [
  defineMethod({
    name: 'projectContext.list',
    permission: 'workspace',
    params: ProjectContextTargetParams,
    handler: (params, { runtime }) =>
      runtime.projectContext().snapshot(runtime.projectContextScope(params.repoId))
  }),
  defineMethod({
    name: 'projectContext.setEnabled',
    permission: 'workspace',
    params: ProjectContextEnabledParams,
    handler: async (params, { runtime, caller }) => {
      assertProjectContextReviewer(caller)
      const scope = runtime.projectContextScope(params.repoId)
      const service = runtime.projectContext()
      return service.deps.store.setEnabled(scope, params.expectedRevision, params.enabled)
    }
  }),
  defineMethod({
    name: 'projectContext.review',
    permission: 'workspace',
    params: ProjectContextReviewParams,
    handler: async (params, { runtime, caller }) => {
      assertProjectContextReviewer(caller)
      const scope = runtime.projectContextScope(params.repoId)
      const service = runtime.projectContext()
      return service.deps.store.review(
        scope,
        params.entryId,
        params.expectedRevision,
        params.action,
        Date.now()
      )
    }
  }),
  defineMethod({
    name: 'projectContext.source',
    permission: 'workspace',
    params: ProjectContextEntryParams,
    handler: async (params, context) => {
      const { runtime } = context
      const scope = runtime.projectContextScope(params.repoId)
      const service = runtime.projectContext()
      const snapshot = await service.snapshot(scope)
      const entry = snapshot.entries.find((item) => item.id === params.entryId)
      if (!entry) {
        throw new InvalidArgumentError('Project context item does not exist in this project.')
      }
      const session = await service.deps.resolveSession(entry.source.sessionId)
      if (!session || projectContextScopeKey(session.scope) !== projectContextScopeKey(scope)) {
        throw new InvalidArgumentError(
          'The source session is no longer in this project and execution environment.'
        )
      }
      const host = await requireInstalledStructuredHost(context, entry.source.sessionId, true)
      const item = await host.historyItem(entry.source.sessionId, entry.source.itemId)
      return { item: item ? shortenedAgentJournalItem(item, JOURNAL_ITEM_DETAIL_MAX_BYTES) : null }
    }
  })
]
