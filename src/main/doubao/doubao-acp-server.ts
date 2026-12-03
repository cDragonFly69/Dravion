import { z } from 'zod'
import { lazyZodSchema } from '../../shared/schema/lazy-zod-schema'
import { DOUBAO_CURRENT_MODEL } from '../../shared/agent-session/options/catalog-providers/agent-session-option-catalog-doubao'
import {
  isAbortSignalReason,
  throwIfSignalAborted,
  waitForPromiseWithSignal
} from '../../shared/concurrency/abort-signal-reason'
import { AcpRpcError } from '../acp/transport/acp-errors'
import type { AcpJsonRpcPeer } from '../acp/transport/acp-json-rpc-peer'
import type { DoubaoBridge } from './doubao-bridge'
import type { DoubaoSession, DoubaoSessionStore } from './doubao-session-store'
import { DoubaoTurn } from './doubao-turn'

const sessionIdSchema = lazyZodSchema(() => z.object({ sessionId: z.string().uuid() }))
const metaSchema = lazyZodSchema(() =>
  z.object({ _meta: z.object({ dravionInstructions: z.string() }).optional() })
)
const promptSchema = lazyZodSchema(() =>
  sessionIdSchema.extend({
    prompt: z.array(z.object({ type: z.literal('text'), text: z.string() })).min(1)
  })
)
export const DOUBAO_MODEL = { modelId: DOUBAO_CURRENT_MODEL.id, name: DOUBAO_CURRENT_MODEL.label }
const models = { availableModels: [DOUBAO_MODEL], currentModelId: DOUBAO_MODEL.modelId }

export class DoubaoAcpServer {
  private readonly turns = new Map<string, DoubaoTurn>()
  constructor(
    private readonly peer: Pick<AcpJsonRpcPeer, 'request' | 'notify'>,
    private readonly bridge: DoubaoBridge,
    private readonly store: DoubaoSessionStore
  ) {}

  async request(method: string, value: unknown): Promise<unknown> {
    switch (method) {
      case 'initialize':
        return {
          protocolVersion: 1,
          agentInfo: { name: 'dravion-doubao', version: '1.0.0', title: '豆包' },
          agentCapabilities: { loadSession: true, promptCapabilities: {}, mcpCapabilities: {} },
          authMethods: []
        }
      case 'session/new': {
        const { _meta } = metaSchema.parse(value)
        const session = await this.store.create(_meta?.dravionInstructions ?? '')
        await this.commands(session.id)
        return { sessionId: session.id, models }
      }
      case 'session/load': {
        const { sessionId } = sessionIdSchema.parse(value)
        const session = await this.store.read(sessionId)
        const { _meta } = metaSchema.parse(value)
        if (_meta) {
          await this.store.save({ ...session, instructions: _meta.dravionInstructions })
        }
        await this.commands(sessionId)
        return { models }
      }
      case 'session/set_model': {
        const parsed = sessionIdSchema.extend({ modelId: z.literal('app-current') }).parse(value)
        await this.store.read(parsed.sessionId)
        return {}
      }
      case 'session/prompt':
        return this.prompt(value)
      default:
        throw new AcpRpcError(-32601, `Unsupported Doubao method: ${method}`)
    }
  }

  cancel(value: unknown): void {
    const parsed = sessionIdSchema.safeParse(value)
    if (parsed.success) {
      this.turns.get(parsed.data.sessionId)?.cancel()
    }
  }

  close(): void {
    for (const turn of this.turns.values()) {
      turn.cancel()
    }
  }

  private async bind(session: DoubaoSession, signal: AbortSignal): Promise<DoubaoSession | null> {
    throwIfSignalAborted(signal)
    const snapshot = await this.bridge({ action: 'snapshot' })
    if (!snapshot.conversationId) {
      throw new Error('请先在豆包中打开要绑定的对话，再发送消息。')
    }
    const result = await waitForPromiseWithSignal(
      this.peer.request(
        'elicitation/create',
        {
          sessionId: session.id,
          mode: 'form',
          message: `将这个 Tavro 会话绑定到豆包当前对话「${snapshot.title || '未命名'}」？后续消息会发送到该对话。豆包只能处理聊天文本，不能使用项目文件和 Tavro 工具。`,
          requestedSchema: {
            type: 'object',
            properties: {
              bind: {
                type: 'string',
                title: '选择豆包对话',
                oneOf: [
                  { const: 'bind', title: '绑定当前对话并发送' },
                  { const: 'cancel', title: '取消' }
                ]
              }
            },
            required: ['bind']
          }
        },
        { timeoutMs: null }
      ),
      signal
    )
    const answer = z
      .object({ action: z.literal('accept'), content: z.object({ bind: z.literal('bind') }) })
      .safeParse(result)
    if (!answer.success) {
      return null
    }
    const current = await this.bridge({ action: 'snapshot' })
    if (current.conversationId !== snapshot.conversationId) {
      throw new Error('确认期间豆包对话发生变化，消息未发送。')
    }
    throwIfSignalAborted(signal)
    const bound = { ...session, conversationId: snapshot.conversationId }
    await this.store.save(bound)
    return bound
  }

  private async prompt(value: unknown): Promise<unknown> {
    const { sessionId, prompt } = promptSchema.parse(value)
    if (this.turns.has(sessionId)) {
      throw new Error('豆包当前会话仍在运行。')
    }
    const turn = new DoubaoTurn(this.bridge, this.store)
    this.turns.set(sessionId, turn)
    try {
      const saved = await this.store.read(sessionId)
      const text = prompt.map((part) => part.text).join('\n\n')
      if (text.trim() === '/recover') {
        const result = await turn.recover(sessionId)
        return await this.finish(sessionId, result)
      }
      if (text.trim() === '/release') {
        return await this.release(sessionId, turn.signal)
      }
      const session = saved.conversationId ? saved : await this.bind(saved, turn.signal)
      if (!session) {
        return this.finish(sessionId, { text: '', cancelled: true })
      }
      const message =
        session.instructions && session.deliveredInstructions !== session.instructions
          ? `本次会话的工作说明（仅处理文本，不可调用 Tavro 工具）：\n${session.instructions}\n\n用户消息：\n${text}`
          : text
      const result = await turn.run(session, message)
      if (!result.cancelled) {
        await this.store.save({ ...session, deliveredInstructions: session.instructions })
      }
      return await this.finish(sessionId, result)
    } catch (error) {
      if (isAbortSignalReason(turn.signal, error)) {
        return this.finish(sessionId, { text: '', cancelled: true })
      }
      throw new AcpRpcError(-32001, error instanceof Error ? error.message : '豆包调用失败。')
    } finally {
      this.turns.delete(sessionId)
    }
  }

  private async release(sessionId: string, signal: AbortSignal): Promise<unknown> {
    const unlock = await this.store.acquire()
    try {
      const pending = await this.store.pending()
      if (!pending || pending.sessionId !== sessionId) {
        throw new Error('当前会话没有待确认的豆包调用。')
      }
      const result = await waitForPromiseWithSignal(
        this.peer.request(
          'elicitation/create',
          {
            sessionId,
            mode: 'form',
            message:
              '请先在豆包核对原消息，并确认它已结束。确认后只清除待确认记录，不重发消息；尚未接回的原回复不会自动导入。',
            requestedSchema: {
              type: 'object',
              properties: { ended: { type: 'boolean', title: '我已核对原调用并确认结束' } },
              required: ['ended']
            }
          },
          { timeoutMs: null }
        ),
        signal
      )
      const answer = z
        .object({ action: z.literal('accept'), content: z.object({ ended: z.literal(true) }) })
        .safeParse(result)
      if (!answer.success) {
        throw new Error('未清除待确认记录。')
      }
      const snapshot = await this.bridge({ action: 'snapshot' })
      if (snapshot.conversationId !== pending.conversationId || snapshot.busy) {
        throw new Error('请打开已绑定的豆包对话并停止生成，再确认结束。')
      }
      throwIfSignalAborted(signal)
      await this.store.clearPending()
      return await this.finish(sessionId, {
        text: '已清除待确认记录，没有重新发送消息。',
        cancelled: false
      })
    } finally {
      await unlock()
    }
  }

  private async finish(sessionId: string, result: { text: string; cancelled: boolean }) {
    if (result.text) {
      await this.peer.notify('session/update', {
        sessionId,
        update: {
          sessionUpdate: 'agent_message_chunk',
          content: { type: 'text', text: result.text }
        }
      })
    }
    return { stopReason: result.cancelled ? 'cancelled' : 'end_turn' }
  }

  private commands(sessionId: string) {
    return this.peer.notify('session/update', {
      sessionId,
      update: {
        sessionUpdate: 'available_commands_update',
        availableCommands: [
          { name: 'recover', description: '只读取原豆包调用的回复，不重新发送消息' },
          { name: 'release', description: '核对并确认原调用已结束后解除占用，不重发消息' }
        ]
      }
    })
  }
}
