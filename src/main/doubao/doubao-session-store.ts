import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { lock } from 'proper-lockfile'
import { z } from 'zod'
import { lazyZodSchema } from '../../shared/schema/lazy-zod-schema'

const idSchema = lazyZodSchema(() => z.string().uuid())
const sessionSchema = lazyZodSchema(() =>
  z.object({
    id: idSchema,
    conversationId: z
      .string()
      .regex(/^\d{1,32}$/)
      .optional(),
    instructions: z.string().default(''),
    deliveredInstructions: z.string().optional()
  })
)
const pendingSchema = lazyZodSchema(() =>
  z.object({
    sessionId: idSchema,
    conversationId: z.string().regex(/^\d{1,32}$/),
    message: z.string(),
    submitted: z.string().optional(),
    submittedContext: z.string().optional()
  })
)
export type DoubaoSession = z.infer<typeof sessionSchema>
export type DoubaoPending = z.infer<typeof pendingSchema>

export class DoubaoSessionStore {
  constructor(private readonly root: string) {}

  async create(instructions: string): Promise<DoubaoSession> {
    const session = { id: randomUUID(), instructions }
    await this.save(session)
    return session
  }

  async read(id: string): Promise<DoubaoSession> {
    const session = sessionSchema.parse(JSON.parse(await readFile(this.path(id), 'utf8')))
    if (session.id !== id) {
      throw new Error('豆包会话记录与请求不一致。')
    }
    return session
  }

  save(session: DoubaoSession): Promise<void> {
    return this.write(this.path(session.id), sessionSchema.parse(session))
  }

  async pending(): Promise<DoubaoPending | null> {
    try {
      return pendingSchema.parse(
        JSON.parse(await readFile(join(this.root, 'pending.json'), 'utf8'))
      )
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return null
      }
      throw error
    }
  }

  savePending(pending: DoubaoPending): Promise<void> {
    return this.write(join(this.root, 'pending.json'), pendingSchema.parse(pending))
  }

  clearPending(): Promise<void> {
    return unlink(join(this.root, 'pending.json'))
  }

  async acquire(): Promise<() => Promise<void>> {
    await mkdir(this.root, { recursive: true, mode: 0o700 })
    try {
      return await lock(this.root, { stale: 60_000, update: 20_000, retries: 0 })
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ELOCKED') {
        throw new Error('另一个 Tavro 会话正在使用豆包，请等它结束。')
      }
      throw error
    }
  }

  private path(id: string): string {
    return join(this.root, `${idSchema.parse(id)}.json`)
  }

  private async write(path: string, value: unknown): Promise<void> {
    await mkdir(this.root, { recursive: true, mode: 0o700 })
    const staging = `${path}.${randomUUID()}.tmp`
    await writeFile(staging, JSON.stringify(value), { mode: 0o600, flag: 'wx' })
    await rename(staging, path)
  }
}
