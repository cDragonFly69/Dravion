import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, expect, it } from 'vitest'
import { DoubaoAcpServer } from './doubao-acp-server'
import { DoubaoSessionStore } from './doubao-session-store'
import type { DoubaoBridge } from './doubao-bridge'

const roots: string[] = []
afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

it.each(['hello', '/release'])(
  'cancels %s without sending or discarding a pending call',
  async (message) => {
    const root = await mkdtemp(join(tmpdir(), 'dravion-doubao-cancel-'))
    roots.push(root)
    const store = new DoubaoSessionStore(root)
    const session = await store.create('')
    const pending = { sessionId: session.id, conversationId: '123', message: 'original' }
    if (message === '/release') {
      await store.savePending(pending)
    }
    const requested = Promise.withResolvers<void>()
    const unanswered = Promise.withResolvers<unknown>()
    const peer = {
      request: <T>() => {
        requested.resolve()
        return unanswered.promise as Promise<T>
      },
      notify: async () => {}
    }
    const bridge: DoubaoBridge = async ({ action }) => {
      if (action !== 'snapshot') {
        throw new Error('Cancellation must never send')
      }
      return { ok: true, conversationId: '123', title: '测试', busy: false, messages: [] }
    }
    const server = new DoubaoAcpServer(peer, bridge, store)
    const result = server.request('session/prompt', {
      sessionId: session.id,
      prompt: [{ type: 'text', text: message }]
    })
    await requested.promise
    server.cancel({ sessionId: session.id })
    expect(await result).toEqual({ stopReason: 'cancelled' })
    unanswered.resolve({ action: 'accept', content: { bind: 'bind', ended: true } })
    expect((await store.read(session.id)).conversationId).toBeUndefined()
    expect(await store.pending()).toEqual(message === '/release' ? pending : null)
    const release = await store.acquire()
    await release()
  }
)

it('refuses a conversation switched while the binding approval was open', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dravion-doubao-bind-'))
  roots.push(root)
  const store = new DoubaoSessionStore(root)
  const session = await store.create('')
  let conversationId = '123'
  const peer = {
    request: async <T>() => {
      conversationId = '456'
      return { action: 'accept', content: { bind: 'bind' } } as T
    },
    notify: async () => {}
  }
  const bridge: DoubaoBridge = async ({ action }) => {
    if (action !== 'snapshot') {
      throw new Error('Unapproved conversation must never receive a send')
    }
    return { ok: true, conversationId, title: '测试', busy: false, messages: [] }
  }
  const server = new DoubaoAcpServer(peer, bridge, store)
  await expect(
    server.request('session/prompt', {
      sessionId: session.id,
      prompt: [{ type: 'text', text: 'hello' }]
    })
  ).rejects.toThrow('确认期间豆包对话发生变化')
  expect((await store.read(session.id)).conversationId).toBeUndefined()
  expect(await store.pending()).toBeNull()
})
