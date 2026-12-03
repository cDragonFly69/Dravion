import { once } from 'node:events'
import { WebSocket } from 'ws'
import { describe, expect, it, vi } from 'vitest'
import { acceptsCodeBridgeUpgrade, createCodeExtensionBridge } from './code-server-extension-bridge'

describe('Code extension bridge', () => {
  it('validates display-only dirty labels and clears them on invalid state or disconnect', async () => {
    const state = vi.fn()
    const bridge = await createCodeExtensionBridge('/project', state, vi.fn())
    const socket = new WebSocket(bridge.url)
    const publish = (dirtyFiles: unknown, dirtyCount = 1) =>
      socket.send(
        JSON.stringify({
          type: 'state',
          root: '/project',
          dirtyCount,
          dirtyFiles
        })
      )
    try {
      await once(socket, 'open')
      for (const invalid of [['a', 'b'], [''], ['x'.repeat(161)], ['line\nbreak'], [1], 'file']) {
        publish(['src/app.ts'])
        await vi.waitFor(() =>
          expect(state).toHaveBeenLastCalledWith({ dirtyCount: 1, dirtyFiles: ['src/app.ts'] })
        )
        publish(invalid)
        await vi.waitFor(() =>
          expect(state).toHaveBeenLastCalledWith({
            dirtyCount: null,
            error: 'The Code extension sent an invalid unsaved file list.'
          })
        )
        await expect(bridge.command({ kind: 'assertClean' })).rejects.toThrow('not ready')
      }
      publish(['src/app.ts'])
      await vi.waitFor(() =>
        expect(state).toHaveBeenLastCalledWith({ dirtyCount: 1, dirtyFiles: ['src/app.ts'] })
      )
      socket.close()
      await vi.waitFor(() =>
        expect(state).toHaveBeenLastCalledWith({
          dirtyCount: null,
          error: 'The Code extension disconnected. Unsaved state is unknown.'
        })
      )
    } finally {
      socket.terminate()
      await bridge.close()
    }
  })

  it('reports missing activation without declaring drafts clean, then accepts a late connection', async () => {
    const state = vi.fn()
    const bridge = await createCodeExtensionBridge('/project', state, vi.fn())
    let socket: WebSocket | undefined
    try {
      vi.useFakeTimers()
      bridge.expectConnection()
      bridge.expectConnection()
      await vi.advanceTimersByTimeAsync(30_000)
      expect(state).toHaveBeenCalledExactlyOnceWith({
        dirtyCount: null,
        error:
          'The Code extension did not connect. Unsaved state is unknown. Restart Code to reconnect.'
      })
      await expect(bridge.command({ kind: 'assertClean' })).rejects.toThrow('not ready')
      vi.useRealTimers()
      socket = new WebSocket(bridge.url)
      await once(socket, 'open')
      socket.send(JSON.stringify({ type: 'state', root: '/project', dirtyCount: 2 }))
      await vi.waitFor(() => expect(state).toHaveBeenLastCalledWith({ dirtyCount: 2 }))
      const message = once(socket, 'message')
      const command = bridge.command({ kind: 'assertClean' })
      const failed = expect(command).rejects.toThrow('Save your draft')
      const [raw] = await message
      socket.send(
        JSON.stringify({
          type: 'reply',
          id: JSON.parse(raw.toString()).id,
          ok: false,
          error: 'Save your draft'
        })
      )
      await failed
    } finally {
      vi.useRealTimers()
      socket?.terminate()
      await bridge.close()
    }
  })

  it('rejects browser origins, wrong tokens and additional URL components', () => {
    expect(acceptsCodeBridgeUpgrade('/secret', undefined, 'secret')).toBe(true)
    expect(acceptsCodeBridgeUpgrade('/secret', 'http://127.0.0.1', 'secret')).toBe(false)
    expect(acceptsCodeBridgeUpgrade('/secret', 'null', 'secret')).toBe(false)
    expect(acceptsCodeBridgeUpgrade('/other', undefined, 'secret')).toBe(false)
    expect(acceptsCodeBridgeUpgrade('/secret?extra', undefined, 'secret')).toBe(false)
  })

  it('accepts the extension, sends real commands, and fails closed on root change and disconnect', async () => {
    const state = vi.fn()
    const bridge = await createCodeExtensionBridge('/project', state, vi.fn())
    const socket = new WebSocket(bridge.url)
    try {
      await once(socket, 'open')
      await expect(bridge.command({ kind: 'saveAll' })).rejects.toThrow('not ready')
      socket.send(JSON.stringify({ type: 'state', root: '/project', dirtyCount: 1 }))
      await vi.waitFor(() => expect(state).toHaveBeenLastCalledWith({ dirtyCount: 1 }))
      const commandMessage = once(socket, 'message')
      const command = bridge.command({ kind: 'saveAll' })
      const [raw] = await commandMessage
      const request = JSON.parse(raw.toString())
      expect(request.command).toEqual({ kind: 'saveAll' })
      socket.send(JSON.stringify({ type: 'reply', id: request.id, ok: true }))
      await command
      socket.send(JSON.stringify({ type: 'state', root: '/other', dirtyCount: 0 }))
      await vi.waitFor(() =>
        expect(state).toHaveBeenLastCalledWith(expect.objectContaining({ dirtyCount: null }))
      )
      await expect(bridge.command({ kind: 'refresh' })).rejects.toThrow('not ready')
      socket.send(JSON.stringify({ type: 'state', root: '/project', dirtyCount: 0 }))
      await vi.waitFor(() => expect(state).toHaveBeenLastCalledWith({ dirtyCount: 0 }))
      const pending = bridge.command({ kind: 'refresh' })
      const failed = expect(pending).rejects.toThrow('disconnected')
      socket.close()
      await failed
      expect(state).toHaveBeenLastCalledWith(expect.objectContaining({ dirtyCount: null }))
    } finally {
      socket.terminate()
      await bridge.close()
      await bridge.close()
    }
  })

  it('forwards folder requests only from a ready authenticated extension with a valid root and path', async () => {
    const state = vi.fn()
    const openFolder = vi.fn()
    const bridge = await createCodeExtensionBridge('/project', state, openFolder)
    const socket = new WebSocket(bridge.url)
    const publish = (message: unknown) => socket.send(JSON.stringify(message))
    try {
      await once(socket, 'open')
      publish({ type: 'openFolder', root: '/project', path: '/too-early' })
      publish({ type: 'state', root: '/project', dirtyCount: 0 })
      await vi.waitFor(() => expect(state).toHaveBeenLastCalledWith({ dirtyCount: 0 }))
      expect(openFolder).not.toHaveBeenCalled()
      publish({ type: 'openFolder', root: '/project', path: '/next-project' })
      await vi.waitFor(() => expect(openFolder).toHaveBeenCalledExactlyOnceWith('/next-project'))
      openFolder.mockClear()
      for (const request of [
        { root: '/other', path: '/next-project' },
        { root: '/project', path: 'relative' },
        { root: '/project', path: '/invalid\0folder' },
        { root: '/project', path: `/${'x'.repeat(8_192)}` },
        { root: '/project', path: ['/first', '/second'] }
      ]) {
        publish({ type: 'state', root: '/project', dirtyCount: 0 })
        await vi.waitFor(() => expect(state).toHaveBeenLastCalledWith({ dirtyCount: 0 }))
        publish({ type: 'openFolder', ...request })
        await vi.waitFor(() =>
          expect(state).toHaveBeenLastCalledWith(expect.objectContaining({ dirtyCount: null }))
        )
      }
      publish({ type: 'openFolder', root: '/project', path: '/still-not-ready' })
      const pong = once(socket, 'pong')
      socket.ping()
      await pong
      expect(openFolder).not.toHaveBeenCalled()
    } finally {
      socket.terminate()
      await bridge.close()
    }
  })

  it('denies a browser websocket even with the correct capability URL', async () => {
    const bridge = await createCodeExtensionBridge('/project', vi.fn(), vi.fn())
    const browser = new WebSocket(bridge.url, { origin: 'http://127.0.0.1:32000' })
    try {
      const [error] = await once(browser, 'error')
      expect(error.message).toContain('403')
    } finally {
      browser.terminate()
      await bridge.close()
    }
  })
})
