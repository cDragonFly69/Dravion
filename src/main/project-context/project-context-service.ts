import type { AgentSessionJournal } from '../native-chat/agent-session-journal/journal-store'
import type { JournalWriterCommit } from '../native-chat/agent-session-journal/journal-writer-changes'
import type { StructuredAgentSessionTurnContext } from '../native-chat/agent-session-wire/structured-agent-session-turn-context'
import { parseAgentJournalItemKey } from '../../shared/agent-session/journal/agent-session-journal-item-key'
import {
  projectContextScopeKey,
  type ProjectContextScope
} from '../../shared/project-context/project-context-contract'
import { captureProjectContextItem, type ProjectContextOrigin } from './project-context-capture'
import type {
  ProjectContextStore,
  ProjectContextCandidate,
  ProjectContextSourceRevision
} from './project-context-store'
import { projectContextPacket } from './project-context-packet'

export type ProjectContextSession = { scope: ProjectContextScope; origin: ProjectContextOrigin }
type CaptureQueue = {
  pending: Promise<void>
  jobs: ((target: ProjectContextSession) => Promise<void>)[]
}

export class ProjectContextService {
  private readonly queues = new Map<string, CaptureQueue>()
  private readonly sessionScopes = new Map<string, string>()

  constructor(
    readonly deps: {
      store: ProjectContextStore
      resolveSession: (sessionId: string) => Promise<ProjectContextSession | null>
      warn: (message: string, error: unknown) => void
      now?: () => number
    }
  ) {}

  private async resolveSession(sessionId: string) {
    const target = await this.deps.resolveSession(sessionId)
    if (target) {
      this.sessionScopes.set(sessionId, projectContextScopeKey(target.scope))
    } else {
      this.sessionScopes.delete(sessionId)
    }
    return target
  }

  private warn(sessionId: string, error: unknown): void {
    this.deps.warn(
      `Project context capture failed for session ${sessionId}; pending records retained for retry`,
      error
    )
  }

  async flush(scope?: ProjectContextScope): Promise<void> {
    const scopeKey = scope && projectContextScopeKey(scope)
    const results = await Promise.allSettled(
      [...this.queues].map(async ([sessionId, queue]) => {
        if (queue.jobs.length === 0) {
          return
        }
        if (scopeKey) {
          try {
            await this.resolveSession(sessionId)
          } catch (error) {
            this.warn(sessionId, error)
            // A cached scope attributes failure; it never authorizes capture with stale metadata.
            if (queue.jobs.length > 0 && this.sessionScopes.get(sessionId) === scopeKey) {
              throw error
            }
            return
          }
          if (this.sessionScopes.get(sessionId) !== scopeKey) {
            return
          }
        }
        await this.retry(sessionId, queue)
      })
    )
    const errors = results.flatMap((result) =>
      result.status === 'rejected' ? [result.reason] : []
    )
    if (errors.length === 1) {
      throw errors[0]
    }
    if (errors.length > 1) {
      throw new AggregateError(errors, 'Project context capture failed for multiple sessions.')
    }
  }

  private retry(sessionId: string, queue: CaptureQueue): Promise<void> {
    const attempt = queue.pending.then(async () => {
      while (queue.jobs.length > 0) {
        const target = await this.resolveSession(sessionId)
        if (target) {
          await queue.jobs[0]!(target)
        }
        queue.jobs.shift()
      }
      if (this.queues.get(sessionId) === queue) {
        this.queues.delete(sessionId)
      }
    })
    queue.pending = attempt.catch((error) => this.warn(sessionId, error))
    return attempt
  }

  async snapshot(scope: ProjectContextScope) {
    const before = await this.deps.store.snapshot(scope)
    if (!before.enabled) {
      return before
    }
    try {
      await this.flush(scope)
    } catch (error) {
      const after = await this.deps.store.snapshot(scope)
      if (after.enabled) {
        throw error
      }
      return after
    }
    return this.deps.store.snapshot(scope)
  }

  observe(
    sessionId: string,
    journal: AgentSessionJournal,
    commit: JournalWriterCommit | undefined
  ): void {
    if (!commit?.publication) {
      return
    }
    const publication = commit.publication
    const accepted =
      publication.promptDispatches?.filter((dispatch) => dispatch.state === 'accepted') ?? []
    const relevant = publication.items.filter(
      ({ body }) =>
        body.kind === 'diff' ||
        (body.kind === 'tool-call' && body.state !== 'running') ||
        (body.kind === 'message' &&
          (body.role === 'user' || body.state !== 'running' || body.completedAt !== undefined))
    )
    if (
      relevant.length === 0 &&
      publication.receipts.length === 0 &&
      accepted.length === 0 &&
      !publication.removedItemIds?.length
    ) {
      return
    }
    const queue: CaptureQueue = this.queues.get(sessionId) ?? {
      pending: Promise.resolve(),
      jobs: []
    }
    this.queues.set(sessionId, queue)
    queue.jobs.push(async (target) => {
      const candidates: ProjectContextCandidate[] = []
      const sources: ProjectContextSourceRevision[] = []
      for (const item of relevant) {
        const identity = parseAgentJournalItemKey(item.itemId)
        const input =
          identity?.provider === 'tavro'
            ? await journal.reads.submission(identity.clientMessageId)
            : null
        // Only the host admission's provenance confirms personal text; provider echoes do not.
        if (item.body.kind === 'message' && item.body.role === 'user' && !input) {
          continue
        }
        if (item.recovered) {
          continue
        }
        candidates.push(
          ...captureProjectContextItem(item, target.origin, input?.source?.kind === 'user')
        )
        sources.push({ sessionId, itemId: item.itemId, itemRevision: item.revision })
      }
      await this.deps.store.capture(target.scope, candidates, sources)
      await this.deps.store.retireSources(
        target.scope,
        sessionId,
        publication.removedItemIds ?? [],
        this.deps.now?.() ?? Date.now()
      )
      for (const receipt of publication.receipts) {
        await this.deps.store.received(
          target.scope,
          sessionId,
          receipt.clientMessageId,
          receipt.acceptedAt
        )
      }
      // Some providers accept a send without echoing an item, so no item receipt exists.
      for (const dispatch of accepted) {
        if (
          publication.receipts.some(
            (receipt) => receipt.clientMessageId === dispatch.clientMessageId
          )
        ) {
          continue
        }
        const submission = await journal.reads.submission(dispatch.clientMessageId)
        if (
          submission?.dispatchState === 'accepted' &&
          !submission.recovered &&
          submission.resolvedAt !== null
        ) {
          await this.deps.store.received(
            target.scope,
            sessionId,
            dispatch.clientMessageId,
            submission.resolvedAt
          )
        }
      }
    })
    void this.retry(sessionId, queue)
  }

  private async plan(sessionId: string, clientMessageId: string | undefined) {
    if (!clientMessageId) {
      return null
    }
    const target = await this.resolveSession(sessionId)
    if (!target) {
      return null
    }
    const snapshot = await this.snapshot(target.scope)
    const text = await this.deps.store.prepare(target.scope, (current) =>
      projectContextPacket(snapshot.enabled ? current : snapshot, {
        sessionId,
        sessionName: target.origin.sessionName,
        agent: target.origin.agent,
        clientMessageId,
        preparedAt: this.deps.now?.() ?? Date.now()
      })
    )
    // A transport write is not a receipt. Only the journal's acceptance above proves reception.
    return { text, given: () => {} }
  }

  withTurnContext(
    previous: StructuredAgentSessionTurnContext | undefined
  ): StructuredAgentSessionTurnContext {
    const combine = async (
      prior: Promise<Awaited<ReturnType<StructuredAgentSessionTurnContext['plan']>>>,
      sessionId: string,
      clientMessageId?: string
    ) => {
      const [existing, shared] = await Promise.all([prior, this.plan(sessionId, clientMessageId)])
      if (!shared) {
        return existing
      }
      return {
        ...existing,
        text: [existing?.text, shared.text].filter(Boolean).join('\n\n'),
        given: existing?.given ?? shared.given
      }
    }
    return {
      ...previous,
      plan: (id, message, held, delivery) =>
        combine(
          previous?.plan(id, message, held, delivery) ?? Promise.resolve(null),
          id,
          delivery?.clientMessageId
        ),
      launchUpdate: (id, held, delivery) =>
        combine(
          previous?.launchUpdate?.(id, held, delivery) ?? Promise.resolve(null),
          id,
          delivery?.clientMessageId
        )
    }
  }
}
