import { expect, test, vi } from 'vitest'
import { CodexAppServerRequestError } from '../../app-server/codex-app-server-request-error'
import { openCodexThread } from './codex-structured-thread-open'

const launch = {
  cwd: '/synthetic-project',
  resumeThreadId: 'original',
  modelProvider: 'selected-provider',
  model: 'vendor/custom-model'
}

function providerRefusal(): Error {
  return new CodexAppServerRequestError(
    'thread/resume',
    -32600,
    "Cannot change this thread's model provider from `previous` to `selected-provider` on resume."
  )
}

test.each(['refused', 'ignored'])(
  'continues saved context when the provider override is %s',
  async (mode) => {
    const request = vi.fn(async (method: string) => {
      if (method === 'thread/resume') {
        if (mode === 'refused') {
          throw providerRefusal()
        }
        return { thread: { id: 'original' }, modelProvider: 'previous' }
      }
      if (method === 'thread/fork') {
        return { thread: { id: 'continuation' }, modelProvider: launch.modelProvider }
      }
      return {}
    })
    await expect(openCodexThread({ request }, launch, 1000)).resolves.toMatchObject({
      threadId: 'continuation',
      forkedFromThreadId: 'original'
    })
    expect(request.mock.calls.map(([method]) => method)).toEqual([
      'thread/resume',
      ...(mode === 'ignored' ? ['thread/unsubscribe'] : []),
      'thread/fork'
    ])
    expect(request).toHaveBeenLastCalledWith(
      'thread/fork',
      expect.objectContaining({
        threadId: 'original',
        modelProvider: launch.modelProvider,
        model: launch.model
      }),
      { timeoutMs: 1000 }
    )
  }
)

test('continues an existing OpenAI thread on HTTPS without changing a custom provider', async () => {
  const request = vi.fn(async (method: string) => {
    if (method === 'thread/resume') {
      return { thread: { id: 'original', turns: [] }, modelProvider: 'openai' }
    }
    if (method === 'thread/fork') {
      return { thread: { id: 'continued', turns: [] }, modelProvider: 'dravion_openai_https' }
    }
    return {}
  })
  const result = await openCodexThread(
    { request },
    {
      cwd: '/synthetic',
      resumeThreadId: 'original',
      httpProvider: 'dravion_openai_https',
      model: 'selected-model'
    },
    1000
  )
  expect(result).toMatchObject({
    threadId: 'continued',
    forkedFromThreadId: 'original',
    modelProvider: 'dravion_openai_https'
  })
  expect(request.mock.calls.map(([method]) => method)).toEqual([
    'thread/resume',
    'thread/unsubscribe',
    'thread/fork'
  ])
  request.mockClear()
  request.mockImplementation(async () => ({
    thread: { id: 'original', turns: [] },
    modelProvider: 'custom'
  }))
  expect(
    await openCodexThread(
      { request },
      { cwd: '/synthetic', resumeThreadId: 'original', httpProvider: 'dravion_openai_https' },
      1000
    )
  ).toMatchObject({ threadId: 'original', modelProvider: 'custom' })
  expect(request.mock.calls.map(([method]) => method)).toEqual(['thread/resume'])
})

test('uses configured custom providers for new threads and refuses an unreadable configuration', async () => {
  const request = vi.fn(async (method: string) =>
    method === 'config/read'
      ? { config: { model_provider: 'custom' } }
      : { thread: { id: 'new', turns: [] }, modelProvider: 'custom' }
  )
  expect(
    await openCodexThread(
      { request },
      { cwd: '/synthetic', resumeThreadId: null, httpProvider: 'dravion_openai_https' },
      1000
    )
  ).toMatchObject({ modelProvider: 'custom' })
  expect(request).toHaveBeenLastCalledWith(
    'thread/start',
    expect.objectContaining({ modelProvider: 'custom' }),
    { timeoutMs: 1000 }
  )
  request.mockRejectedValue(new Error('config unavailable'))
  await expect(
    openCodexThread(
      { request },
      { cwd: '/synthetic', resumeThreadId: null, httpProvider: 'dravion_openai_https' },
      1000
    )
  ).rejects.toThrow('config unavailable')
})

test('a continuation with the wrong provider fails once without retrying or sending', async () => {
  const request = vi.fn(async (method: string) => {
    if (method === 'thread/resume') {
      throw providerRefusal()
    }
    return { thread: { id: 'continuation' }, modelProvider: 'wrong-provider' }
  })
  await expect(openCodexThread({ request }, launch, 1000)).rejects.toThrow('No message was sent')
  expect(request.mock.calls.map(([method]) => method)).toEqual(['thread/resume', 'thread/fork'])
})

test('continues a saved thread when its old provider was removed from Codex configuration', async () => {
  const request = vi.fn(async (method: string) => {
    if (method === 'thread/resume') {
      throw new CodexAppServerRequestError(
        'thread/resume',
        -32600,
        'This chat uses model provider “old-provider”, which is no longer configured. Restore this provider’s configuration to continue.'
      )
    }
    return { thread: { id: 'continued' }, modelProvider: launch.modelProvider }
  })
  await expect(openCodexThread({ request }, launch, 1000)).resolves.toMatchObject({
    threadId: 'continued',
    forkedFromThreadId: 'original',
    modelProvider: launch.modelProvider
  })
  expect(request.mock.calls.map(([method]) => method)).toEqual(['thread/resume', 'thread/fork'])
  expect(request).toHaveBeenLastCalledWith(
    'thread/fork',
    expect.objectContaining({ threadId: 'original', modelProvider: launch.modelProvider }),
    { timeoutMs: 1000 }
  )
})

test('does not guess a replacement provider when a saved provider was removed', async () => {
  const error = new CodexAppServerRequestError(
    'thread/resume',
    -32600,
    'This chat uses model provider “old-provider”, which is no longer configured. Restore this provider’s configuration to continue.'
  )
  const request = vi.fn().mockRejectedValue(error)
  await expect(
    openCodexThread({ request }, { cwd: '/synthetic-project', resumeThreadId: 'original' }, 1000)
  ).rejects.toMatchObject({
    providerDiagnostic: {
      text: error.message,
      audience: 'person'
    }
  })
  expect(request).toHaveBeenCalledTimes(1)
})

test('resolves the selected HTTP provider before forking a thread with a removed provider', async () => {
  const request = vi.fn(async (method: string) => {
    if (method === 'thread/resume') {
      throw new CodexAppServerRequestError(
        'thread/resume',
        -32600,
        'This chat uses model provider “old-provider”, which is no longer configured. Restore this provider’s configuration to continue.'
      )
    }
    if (method === 'config/read') {
      return { config: { model_provider: 'selected-provider' } }
    }
    return { thread: { id: 'continued' }, modelProvider: 'selected-provider' }
  })
  await expect(
    openCodexThread(
      { request },
      { cwd: '/synthetic-project', resumeThreadId: 'original', httpProvider: 'selected-http' },
      1000
    )
  ).resolves.toMatchObject({
    threadId: 'continued',
    forkedFromThreadId: 'original',
    modelProvider: 'selected-provider'
  })
  expect(request.mock.calls.map(([method]) => method)).toEqual([
    'thread/resume',
    'config/read',
    'thread/fork'
  ])
  expect(request).toHaveBeenLastCalledWith(
    'thread/fork',
    expect.objectContaining({ threadId: 'original', modelProvider: 'selected-provider' }),
    { timeoutMs: 1000 }
  )
})

test.each([null, undefined])('unset provider %s keeps the OpenAI default', async (provider) => {
  const request = async (method: string) =>
    method === 'config/read'
      ? { config: { model_provider: provider } }
      : { thread: { id: 'new', turns: [] }, modelProvider: 'dravion_openai_https' }
  expect(
    await openCodexThread(
      { request },
      { cwd: '/synthetic', resumeThreadId: null, httpProvider: 'dravion_openai_https' },
      1000
    )
  ).toMatchObject({ threadId: 'new', modelProvider: 'dravion_openai_https' })
})

test('starts a fresh thread on the newly selected provider when Codex also refuses to fork an unconfigured provider', async () => {
  const request = vi.fn(async (method: string) => {
    if (method === 'thread/resume' || method === 'thread/fork') {
      throw new CodexAppServerRequestError(
        method,
        -32600,
        'This chat uses model provider "tavro_cc_switch", which is no longer configured. Restore this provider\'s configuration to continue.'
      )
    }
    return { thread: { id: 'fresh-openai-thread' }, modelProvider: 'openai' }
  })
  await expect(
    openCodexThread(
      { request },
      { cwd: '/synthetic-project', resumeThreadId: 'original', modelProvider: 'openai' },
      1000
    )
  ).resolves.toMatchObject({
    threadId: 'fresh-openai-thread',
    supersededThreadId: 'original',
    modelProvider: 'openai'
  })
  expect(request.mock.calls.map(([method]) => method)).toEqual([
    'thread/resume',
    'thread/fork',
    'thread/start'
  ])
  expect(request).toHaveBeenLastCalledWith(
    'thread/start',
    expect.objectContaining({ modelProvider: 'openai' }),
    { timeoutMs: 1000 }
  )
})

test('recovers when real app-server errors prefix the missing-provider message with method context', async () => {
  const detail =
    'This chat uses model provider “tavro_cc_switch”, which is no longer configured. Restore this provider’s configuration to continue.'
  const request = vi.fn(async (method: string) => {
    if (method === 'thread/resume' || method === 'thread/fork') {
      throw new CodexAppServerRequestError(
        method,
        -32600,
        `codex app-server ${method} failed: ${detail}`,
        detail
      )
    }
    return { thread: { id: 'fresh-http-thread' }, modelProvider: 'dravion_openai_https' }
  })
  await expect(
    openCodexThread(
      { request },
      {
        cwd: '/synthetic-project',
        resumeThreadId: 'original',
        modelProvider: 'openai',
        httpProvider: 'dravion_openai_https'
      },
      1000
    )
  ).resolves.toMatchObject({
    threadId: 'fresh-http-thread',
    supersededThreadId: 'original',
    modelProvider: 'dravion_openai_https'
  })
  expect(request.mock.calls.map(([method]) => method)).toEqual([
    'thread/resume',
    'thread/fork',
    'thread/start'
  ])
})

test('unrelated provider failures are preserved without creating a new conversation', async () => {
  const error = new CodexAppServerRequestError('thread/resume', -32600, 'Not authenticated')
  const request = vi.fn().mockRejectedValue(error)
  await expect(openCodexThread({ request }, launch, 1000)).rejects.toBe(error)
  expect(request).toHaveBeenCalledTimes(1)
})
