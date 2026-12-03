import { describe, expect, it } from 'vitest'
import {
  enqueueNativeChatPtySend,
  waitForNativeChatPtyIdle,
  type NativeChatPtySubmissionOutcome
} from './native-chat-pty-send-queue'

describe('native chat PTY send queue', () => {
  it('holds a zero-estimate send and its successor until each is explicitly confirmed', async () => {
    let confirmFirst!: (outcome?: NativeChatPtySubmissionOutcome) => void
    const first = enqueueNativeChatPtySend('zero-estimate', 0, (ctx) => {
      ctx.markWriteStarted()
      confirmFirst = ctx.markSubmitted
    })
    let confirmSecond!: (outcome?: NativeChatPtySubmissionOutcome) => void
    let signalSecondStarted!: () => void
    const secondStarted = new Promise<void>((resolve) => {
      signalSecondStarted = resolve
    })
    const second = enqueueNativeChatPtySend('zero-estimate', 0, (ctx) => {
      confirmSecond = ctx.markSubmitted
      signalSecondStarted()
    })
    let idle = false
    const idlePromise = waitForNativeChatPtyIdle('zero-estimate').then(() => {
      idle = true
    })

    await Promise.resolve()
    expect(first.bodyStarted()).toBe(true)
    expect(first.finished()).toBe(false)
    expect(second.bodyStarted()).toBe(false)
    confirmFirst()
    confirmFirst('uncertain')
    await expect(first.outcome).resolves.toBe('submitted')
    await secondStarted
    expect(second.finished()).toBe(false)
    expect(idle).toBe(false)

    confirmSecond('not-submitted')
    await expect(second.outcome).resolves.toBe('not-submitted')
    await idlePromise
    expect(idle).toBe(true)
  })

  it.each([
    [false, 'not-submitted'],
    [true, 'uncertain']
  ] as const)(
    'preserves cancellation after writeStarted=%s even when confirmation arrives late',
    async (writeStarted, expectedOutcome) => {
      const ptyId = `cancel-${writeStarted}`
      let confirm!: () => void
      const first = enqueueNativeChatPtySend(ptyId, 1, (ctx) => {
        confirm = ctx.markSubmitted
        if (writeStarted) {
          ctx.markWriteStarted()
        }
      })
      const successor = enqueueNativeChatPtySend(ptyId, 1, ({ markSubmitted }) => {
        markSubmitted()
      })

      await Promise.resolve()
      first.cancel()
      confirm()
      await expect(first.outcome).resolves.toBe(expectedOutcome)
      await expect(successor.outcome).resolves.toBe('submitted')
      expect(first.finished()).toBe(true)
      expect(successor.bodyStarted()).toBe(true)
    }
  )

  it('skips a cancelled queued send without releasing the send ahead of it', async () => {
    let confirmFirst!: () => void
    const first = enqueueNativeChatPtySend('cancel-queued', 1, ({ markSubmitted }) => {
      confirmFirst = markSubmitted
    })
    const cancelled = enqueueNativeChatPtySend('cancel-queued', 1, ({ markSubmitted }) => {
      markSubmitted()
    })
    const successor = enqueueNativeChatPtySend('cancel-queued', 1, ({ markSubmitted }) => {
      markSubmitted()
    })

    cancelled.cancel()
    await Promise.resolve()
    expect(first.finished()).toBe(false)
    expect(cancelled.bodyStarted()).toBe(false)
    expect(successor.bodyStarted()).toBe(false)

    confirmFirst()
    await expect(first.outcome).resolves.toBe('submitted')
    await expect(cancelled.outcome).resolves.toBe('not-submitted')
    await expect(successor.outcome).resolves.toBe('submitted')
    expect(cancelled.bodyStarted()).toBe(false)
  })
})
