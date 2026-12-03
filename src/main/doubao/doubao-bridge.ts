import { runProcess } from '@tavro/process-host'
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { lazyZodSchema } from '../../shared/schema/lazy-zod-schema'

const snapshotSchema = lazyZodSchema(() =>
  z.object({
    ok: z.boolean(),
    error: z.string().optional(),
    conversationId: z
      .string()
      .regex(/^\d{1,32}$/)
      .optional(),
    title: z.string(),
    messages: z.array(z.object({ role: z.enum(['user', 'assistant']), text: z.string() })),
    busy: z.boolean(),
    sent: z.boolean().optional(),
    cancelled: z.boolean().optional()
  })
)

export type DoubaoSnapshot = z.infer<typeof snapshotSchema>
export type DoubaoBridgeRequest = {
  action: 'snapshot' | 'send' | 'stop'
  conversationId?: string
  text?: string
  userMessageIndex?: number
}
export type DoubaoBridge = (request: DoubaoBridgeRequest) => Promise<DoubaoSnapshot>

const errors: Record<string, string> = {
  E_ACCESSIBILITY_REQUIRED: '请在系统设置的隐私与安全性、辅助功能中允许 Tavro，然后重试。',
  E_APP_NOT_RUNNING: '请先打开豆包客户端并登录。',
  E_APP_WINDOW_MISSING: '请在豆包中打开要绑定的对话，窗口不要最小化。',
  E_SCREEN_LOCKED: 'Mac 已锁屏，解锁后才能读取豆包回复。',
  E_AMBIGUOUS_WINDOW: '豆包有多个聊天窗口，请只保留需要使用的一个。',
  E_DRAFT_PRESENT: '豆包输入框有未发送的草稿，请先处理；Tavro 没有覆盖它。',
  E_APP_BUSY: '豆包仍在回答，请等当前回答结束。',
  E_SESSION_NOT_VISIBLE: '请在豆包打开已绑定的对话，再继续。',
  E_SESSION_CHANGED: '豆包对话或最后一条消息已改变，没有采用其他消息的回复。',
  E_SEND_UNCONFIRMED: '消息可能已发出，请在豆包核对；不会自动重发。',
  E_STOP_UNCONFIRMED: '尚未确认豆包停止生成，请在豆包核对。',
  E_TIMEOUT: '读取豆包超时，请保持聊天窗口打开后重试。'
}

export class DoubaoBridgeError extends Error {
  constructor(
    readonly code: string,
    readonly sent?: boolean
  ) {
    super(errors[code] ?? `豆包连接失败（${code}），请检查客户端界面后重试。`)
  }
}

export function nativeDoubaoBridge(program: string): DoubaoBridge {
  return async (request) => {
    if (process.platform !== 'darwin') {
      throw new DoubaoBridgeError('E_PLATFORM_UNSUPPORTED', false)
    }
    const result = await runProcess({
      program,
      args: [],
      input: JSON.stringify({ ...request, background: true }),
      timeoutMs: 25_000,
      maxOutputBytes: 2 * 1024 * 1024,
      killOnOutputLimit: true
    })
    if (result.code !== 0 || result.timedOut) {
      throw new DoubaoBridgeError('E_TIMEOUT')
    }
    const snapshot = snapshotSchema.parse(JSON.parse(result.stdout))
    if (!snapshot.ok) {
      throw new DoubaoBridgeError(snapshot.error ?? 'E_BRIDGE_FAIL', snapshot.sent)
    }
    return snapshot
  }
}

const normalize = (text: string): string => text.trim().replace(/\s+/gu, ' ')

export function doubaoSubmissionContext(snapshot: DoubaoSnapshot): string {
  const lastUser = snapshot.messages.findLastIndex((message) => message.role === 'user')
  return createHash('sha256')
    .update(
      JSON.stringify(
        snapshot.messages
          .slice(0, lastUser + 1)
          .map(({ role, text }) => ({ role, text: normalize(text) }))
      )
    )
    .digest('hex')
}

/** Reply ownership is checked again on every read, including reads after a restart. */
export function doubaoReply(
  snapshot: DoubaoSnapshot,
  conversation: string,
  submitted: string,
  context: string
): string {
  const lastUser = snapshot.messages.findLastIndex((message) => message.role === 'user')
  if (
    snapshot.conversationId !== conversation ||
    lastUser === -1 ||
    normalize(snapshot.messages[lastUser]!.text) !== normalize(submitted) ||
    doubaoSubmissionContext(snapshot) !== context
  ) {
    throw new DoubaoBridgeError('E_SESSION_CHANGED')
  }
  return snapshot.messages
    .slice(lastUser + 1)
    .filter((message) => message.role === 'assistant')
    .map((message) => message.text)
    .join('\n\n')
}
