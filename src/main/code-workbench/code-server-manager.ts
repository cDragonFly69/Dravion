import type {
  CodeServerCommand,
  CodeServerOpenRequest,
  CodeServerSession,
  CodeServerState
} from '../../shared/code-workbench/code-server-api'

export type OwnedCodeSession = {
  input: CodeServerOpenRequest
  state: CodeServerState
  opened: Promise<CodeServerSession>
  origin: string | null
  canReplace: () => boolean
  assertClean: () => Promise<void>
  command: (command: CodeServerCommand) => Promise<void>
  close: () => Promise<void>
  notice: (message: string) => void
}

type CodeOwnerDependencies = {
  isCurrent: () => boolean
  authorize: (input: CodeServerOpenRequest) => Promise<CodeServerOpenRequest>
  create: (input: CodeServerOpenRequest) => OwnedCodeSession
}

/** Serializes authority changes without holding the queue while the iframe starts. */
export class CodeServerOwner {
  current: OwnedCodeSession | null = null
  private active = true
  private tail: Promise<unknown> = Promise.resolve()
  private cancelled = new Set<string>()
  private shutdown: Promise<void> | undefined
  private recovery: { sessionId: string; result: Promise<CodeServerSession> } | undefined

  constructor(private readonly dependencies: CodeOwnerDependencies) {}

  private assertCurrent(sessionId?: string): void {
    if (
      !this.active ||
      !this.dependencies.isCurrent() ||
      (sessionId && this.cancelled.has(sessionId))
    ) {
      throw new Error('The Code workspace owner is no longer available.')
    }
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.tail.then(operation)
    // A failed request must not poison later explicit retries; callers still receive its rejection.
    this.tail = result.then(
      () => undefined,
      () => undefined
    )
    return result
  }

  async open(input: CodeServerOpenRequest): Promise<CodeServerSession> {
    const session = await this.enqueue(async () => {
      this.assertCurrent(input.sessionId)
      const authorized = await this.dependencies.authorize(input)
      this.assertCurrent(input.sessionId)
      const previous = this.current
      if (previous?.input.sessionId === authorized.sessionId) {
        if (
          previous.input.root !== authorized.root ||
          previous.input.worktreeId !== authorized.worktreeId
        ) {
          throw new Error('A Code session cannot change workspace identity.')
        }
        return previous
      }
      if (previous) {
        if (!previous.canReplace()) {
          throw new Error(
            'Save the Code workspace before switching folders. Unsaved state must be known.'
          )
        }
        await previous.assertClean()
        await previous.close()
        if (this.current === previous) {
          this.current = null
        }
      }
      this.assertCurrent(input.sessionId)
      const next = this.dependencies.create(authorized)
      this.current = next
      return next
    })
    const result = await session.opened
    this.assertCurrent(input.sessionId)
    if (this.current !== session) {
      throw new Error('The Code workspace was replaced before it opened.')
    }
    return result
  }

  async command(sessionId: string, command: CodeServerCommand): Promise<CodeServerState> {
    this.assertCurrent(sessionId)
    const session = this.current
    if (session?.input.sessionId !== sessionId) {
      throw new Error('The Code workspace is no longer current.')
    }
    await session.command(command)
    this.assertCurrent(sessionId)
    if (this.current !== session) {
      throw new Error('The Code workspace was replaced before the command completed.')
    }
    return { ...session.state }
  }

  recover(sessionId: string): Promise<CodeServerSession> {
    this.assertCurrent(sessionId)
    if (this.recovery?.sessionId === sessionId) {
      return this.recovery.result
    }
    const result = this.enqueue(async () => {
      this.assertCurrent(sessionId)
      const failed = this.current
      if (
        !failed ||
        failed.input.sessionId !== sessionId ||
        (failed.state.phase !== 'failed' && failed.state.phase !== 'unresponsive')
      ) {
        throw new Error('Only a failed or unresponsive Code workspace can be recovered.')
      }
      const authorized = await this.dependencies.authorize(failed.input)
      this.assertCurrent(sessionId)
      if (authorized.root !== failed.input.root) {
        throw new Error('The Code workspace root changed; recovery was stopped.')
      }
      await failed.close()
      this.assertCurrent(sessionId)
      this.current = null
      const replacement = this.dependencies.create(authorized)
      this.current = replacement
      return replacement
    }).then(async (replacement) => {
      const opened = await replacement.opened
      this.assertCurrent(sessionId)
      if (this.current !== replacement) {
        throw new Error('The recovered Code workspace was replaced.')
      }
      return opened
    })
    this.recovery = { sessionId, result }
    void result.then(
      () => {
        this.recovery = undefined
      },
      () => {
        this.recovery = undefined
      }
    )
    return result
  }

  close(sessionId: string): Promise<void> {
    this.assertCurrent()
    const session = this.current?.input.sessionId === sessionId ? this.current : null
    if (session && !session.canReplace()) {
      return Promise.reject(
        new Error('Save the Code workspace before closing. Unsaved state must be known.')
      )
    }
    if (!session) {
      this.cancelled.add(sessionId)
    }
    return this.enqueue(async () => {
      if (session && this.current !== session) {
        return
      }
      if (session) {
        await session.assertClean()
        this.cancelled.add(sessionId)
        await session.close()
      }
      if (session && this.current === session) {
        this.current = null
      }
    })
  }

  retire(): Promise<void> {
    if (this.shutdown) {
      return this.shutdown
    }
    this.active = false
    const closing = this.current?.close()
    this.shutdown = (async () => {
      const results = await Promise.allSettled([closing, this.tail])
      const failure = results.find((result) => result.status === 'rejected')
      if (failure?.status === 'rejected') {
        throw failure.reason
      }
      this.current = null
    })()
    return this.shutdown
  }
}
