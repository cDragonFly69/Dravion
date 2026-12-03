import { once } from 'node:events'
import { createServer } from 'node:http'
import { describe, expect, it, vi } from 'vitest'
import type { Cookies } from 'electron'
import { installCodeAuthCookie, loginCodeServer, parseCodeAuthCookie } from './code-server-auth'

describe('Code server authentication', () => {
  it('requires an HttpOnly server cookie', () => {
    expect(() => parseCodeAuthCookie(['plain=value; SameSite=Lax'])).toThrow('authenticated')
    expect(
      parseCodeAuthCookie(['code-server-session-test=secret; Path=/; HttpOnly; SameSite=Lax'])
    ).toEqual({ name: 'code-server-session-test', value: 'secret' })
  })

  it('keeps authentication in a session cookie and preserves a newer cookie during cleanup', async () => {
    const set = vi.fn<Cookies['set']>(async () => {})
    const get = vi.fn<Cookies['get']>(async () => [
      { name: 'session', value: 'newer', sameSite: 'no_restriction' }
    ])
    const remove = vi.fn(async () => {})
    const cookies: Pick<Cookies, 'set' | 'get' | 'remove'> = { set, get, remove }
    const clear = await installCodeAuthCookie(cookies, 'http://127.0.0.1:32000', {
      name: 'session',
      value: 'original'
    })
    expect(set).toHaveBeenCalledWith({
      url: 'http://127.0.0.1:32000',
      name: 'session',
      value: 'original',
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'no_restriction'
    })
    expect(set.mock.calls[0][0]).not.toHaveProperty('expirationDate')
    await clear()
    expect(remove).not.toHaveBeenCalled()
    get.mockResolvedValueOnce([{ name: 'session', value: 'original', sameSite: 'no_restriction' }])
    await clear()
    expect(remove).toHaveBeenCalledWith('http://127.0.0.1:32000', 'session')
  })

  it('authenticates by POST without credentials in the URL or following redirects', async () => {
    const received: { url?: string; body: string } = { body: '' }
    const server = createServer((request, response) => {
      received.url = request.url
      request.on('data', (chunk) => {
        received.body += chunk.toString()
      })
      request.on('end', () => {
        response
          .writeHead(302, {
            'Set-Cookie': 'code-session=test-auth; HttpOnly; SameSite=Lax',
            Location: 'http://unreachable.invalid/'
          })
          .end()
      })
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address()
    if (!address || typeof address === 'string') {
      throw new Error('Missing test port')
    }
    try {
      const cookie = await loginCodeServer(
        `http://127.0.0.1:${address.port}`,
        'test password',
        new AbortController().signal
      )
      expect(cookie).toEqual({ name: 'code-session', value: 'test-auth' })
      expect(received.url).toBe('/login')
      expect(new URLSearchParams(received.body).get('password')).toBe('test password')
      await expect(
        loginCodeServer('https://example.com', 'secret', new AbortController().signal)
      ).rejects.toThrow('local server')
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve()))
      )
    }
  })
})
