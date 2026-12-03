import { setTimeout as delay } from 'node:timers/promises'
import {
  DoubaoBridgeError,
  doubaoReply,
  doubaoSubmissionContext,
  type DoubaoBridge
} from './doubao-bridge'
import type { DoubaoSessionStore, DoubaoPending, DoubaoSession } from './doubao-session-store'

export class DoubaoUnconfirmedError extends Error {
  constructor(cause: unknown) {
    super(
      `豆包原消息的发送或回复尚未确认，已保留记录，未重发。请在豆包核对后继续读取。${cause instanceof Error ? ` ${cause.message}` : ''}`
    )
  }
}

export class DoubaoTurn {
  private cancelled = false
  private readonly stopping = new AbortController()
  constructor(
    private readonly bridge: DoubaoBridge,
    private readonly store: DoubaoSessionStore,
    private readonly pollMs = 2000,
    private readonly timeoutMs = 30 * 60_000
  ) {}

  get signal(): AbortSignal {
    return this.stopping.signal
  }

  async run(
    session: DoubaoSession,
    message: string
  ): Promise<{ text: string; cancelled: boolean }> {
    if (!session.conversationId) {
      throw new Error('豆包会话尚未绑定。')
    }
    if (!message.trim() || Buffer.byteLength(message) > 50_000) {
      throw new Error('豆包需要 50 KB 以内的非空文本消息。')
    }
    const release = await this.store.acquire()
    try {
      if (this.cancelled) {
        return { text: '', cancelled: true }
      }
      const existing = await this.store.pending()
      if (existing) {
        throw new DoubaoUnconfirmedError(
          new Error(
            '先在原 Tavro 会话使用 /recover 读取原调用，或用 /release 确认结束，当前新消息未发送。'
          )
        )
      }
      const pending: DoubaoPending = {
        sessionId: session.id,
        conversationId: session.conversationId,
        message
      }
      // Persist before pressing Send: a crashed bridge is never evidence that a send did not happen.
      await this.store.savePending(pending)
      let sent
      try {
        sent = await this.bridge({
          action: 'send',
          conversationId: session.conversationId,
          text: message
        })
      } catch (error) {
        if (error instanceof DoubaoBridgeError && error.sent === false) {
          await this.store.clearPending()
          throw error
        }
        throw new DoubaoUnconfirmedError(error)
      }
      const user = sent.messages.findLast((item) => item.role === 'user')
      if (sent.sent !== true || sent.conversationId !== session.conversationId || !user) {
        throw new DoubaoUnconfirmedError(new Error('客户端未确认本条用户消息。'))
      }
      const accepted = {
        ...pending,
        submitted: user.text,
        submittedContext: doubaoSubmissionContext(sent)
      }
      await this.store.savePending(accepted)
      return await this.wait(accepted)
    } finally {
      await release()
    }
  }

  /** Recovery only reads; it cannot press Send, even after a caller repeats the same prompt. */
  async recover(sessionId: string): Promise<{ text: string; cancelled: boolean }> {
    const release = await this.store.acquire()
    try {
      const pending = await this.store.pending()
      if (!pending || pending.sessionId !== sessionId) {
        throw new Error('当前会话没有可恢复的豆包调用。')
      }
      if (!pending.submitted || !pending.submittedContext) {
        throw new DoubaoUnconfirmedError(
          new Error(
            '发送回执缺失，不能自动判定是否发送成功。在豆包核对并停止后，可用 /release 确认结束。'
          )
        )
      }
      return await this.wait(pending)
    } finally {
      await release()
    }
  }

  cancel(): void {
    this.cancelled = true
    this.stopping.abort()
  }

  private async wait(pending: DoubaoPending): Promise<{ text: string; cancelled: boolean }> {
    const deadline = Date.now() + this.timeoutMs
    let last = ''
    let stable = 0
    try {
      while (Date.now() < deadline) {
        const view = await this.bridge({ action: 'snapshot' })
        const reply = doubaoReply(
          view,
          pending.conversationId,
          pending.submitted!,
          pending.submittedContext!
        )
        if (this.cancelled) {
          const stopped = await this.bridge({
            action: 'stop',
            conversationId: pending.conversationId,
            text: pending.submitted,
            userMessageIndex: view.messages.findLastIndex((message) => message.role === 'user')
          })
          if (stopped.cancelled !== true) {
            throw new Error('豆包尚未确认停止。')
          }
          doubaoReply(
            stopped,
            pending.conversationId,
            pending.submitted!,
            pending.submittedContext!
          )
          await this.store.clearPending()
          return { text: '', cancelled: true }
        }
        stable = !view.busy && reply ? (reply === last ? stable + 1 : 1) : 0
        last = reply
        if (stable >= 2) {
          await this.store.clearPending()
          return { text: reply, cancelled: false }
        }
        await delay(this.pollMs, undefined, { signal: this.stopping.signal }).catch(
          (error: unknown) => {
            if (!this.stopping.signal.aborted) {
              throw error
            }
          }
        )
      }
      throw new Error('等待豆包回复超时。')
    } catch (error) {
      throw new DoubaoUnconfirmedError(error)
    }
  }
}
