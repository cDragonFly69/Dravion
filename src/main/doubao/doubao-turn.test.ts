import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it } from 'vitest'
import {
  DoubaoBridgeError,
  doubaoReply,
  doubaoSubmissionContext,
  type DoubaoBridge,
  type DoubaoSnapshot
} from './doubao-bridge'
import { DoubaoSessionStore } from './doubao-session-store'
import { DoubaoTurn } from './doubao-turn'

const roots: string[] = []
afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'dravion-doubao-test-'))
  roots.push(root)
  const store = new DoubaoSessionStore(root)
  const session = { ...(await store.create('')), conversationId: '123' }
  await store.save(session)
  return { root, store, session }
}

const sent: DoubaoSnapshot = {
  ok: true,
  title: '测试',
  conversationId: '123',
  busy: true,
  sent: true,
  messages: [{ role: 'user', text: 'hello' }]
}
const answer: DoubaoSnapshot = {
  ...sent,
  busy: false,
  messages: [...sent.messages, { role: 'assistant', text: 'reply' }]
}

describe('Doubao durable turn ownership', () => {
  it('delivers only the matching stable reply, then releases the shared lock', async () => {
    const { store, session } = await fixture()
    const bridge: DoubaoBridge = async ({ action }) => (action === 'send' ? sent : answer)
    expect(await new DoubaoTurn(bridge, store, 0).run(session, 'hello')).toEqual({
      text: 'reply',
      cancelled: false
    })
    expect(await store.pending()).toBeNull()
    const release = await store.acquire()
    await release()
  })

  it('preserves unknown sends across restart and never resends them', async () => {
    const { root, store, session } = await fixture()
    let sends = 0
    const bridge: DoubaoBridge = async () => {
      sends++
      throw new DoubaoBridgeError('E_SEND_UNCONFIRMED')
    }
    await expect(new DoubaoTurn(bridge, store, 0).run(session, 'hello')).rejects.toThrow('未重发')
    const reopened = new DoubaoSessionStore(root)
    await expect(new DoubaoTurn(bridge, reopened, 0).run(session, 'hello')).rejects.toThrow(
      '/recover'
    )
    await expect(new DoubaoTurn(bridge, reopened, 0).recover(session.id)).rejects.toThrow(
      '发送回执缺失'
    )
    expect(sends).toBe(1)
    expect((await reopened.pending())?.message).toBe('hello')
  })

  it('releases only an explicitly confirmed pre-send failure', async () => {
    const { store, session } = await fixture()
    const bridge: DoubaoBridge = async () => {
      throw new DoubaoBridgeError('E_DRAFT_PRESENT', false)
    }
    await expect(new DoubaoTurn(bridge, store, 0).run(session, 'hello')).rejects.toThrow('草稿')
    expect(await store.pending()).toBeNull()
  })

  it('recovers a recorded receipt after restart without sending', async () => {
    const { root, store, session } = await fixture()
    await store.savePending({
      sessionId: session.id,
      conversationId: '123',
      message: 'hello',
      submitted: 'hello',
      submittedContext: doubaoSubmissionContext(sent)
    })
    const bridge: DoubaoBridge = async ({ action }) => {
      if (action !== 'snapshot') {
        throw new Error('Recovery must never send or stop')
      }
      return answer
    }
    expect(
      await new DoubaoTurn(bridge, new DoubaoSessionStore(root), 0).recover(session.id)
    ).toEqual({ text: 'reply', cancelled: false })
  })

  it('rejects another conversation and a later repeat of identical user text', () => {
    const context = doubaoSubmissionContext(sent)
    expect(() =>
      doubaoReply({ ...answer, conversationId: '456' }, '123', 'hello', context)
    ).toThrow('改变')
    const later: DoubaoSnapshot = { ...answer, messages: [...answer.messages, ...answer.messages] }
    expect(() => doubaoReply(later, '123', 'hello', context)).toThrow('改变')
  })

  it('serializes separate store instances controlling the same client', async () => {
    const { root, store } = await fixture()
    const release = await store.acquire()
    try {
      await expect(new DoubaoSessionStore(root).acquire()).rejects.toThrow('另一个')
    } finally {
      await release()
    }
    const next = await new DoubaoSessionStore(root).acquire()
    await next()
  })

  it('requires an owned native Stop receipt before reporting cancellation', async () => {
    const { store, session } = await fixture()
    let stopConfirmed = false
    const bridge: DoubaoBridge = async ({ action }) => {
      if (action === 'send') {
        turn.cancel()
        return sent
      }
      if (action === 'stop') {
        return { ...sent, busy: false, cancelled: stopConfirmed }
      }
      return sent
    }
    const turn = new DoubaoTurn(bridge, store, 0)
    await expect(turn.run(session, 'hello')).rejects.toThrow('尚未确认停止')
    expect(await store.pending()).not.toBeNull()
    stopConfirmed = true
    const recovery = new DoubaoTurn(bridge, store, 0)
    recovery.cancel()
    expect(await recovery.recover(session.id)).toEqual({ text: '', cancelled: true })
    expect(await store.pending()).toBeNull()
  })
})
