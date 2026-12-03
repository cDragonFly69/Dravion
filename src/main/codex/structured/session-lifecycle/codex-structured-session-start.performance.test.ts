import { expect, it } from 'vitest'
import type { CodexAppServerConnection } from '../../app-server/codex-app-server-connection-types'
import { CodexSubagentExecutions } from '../background-work/codex-subagent-executions'
import { createCodexDispatchEchoes } from '../turns/codex-structured-dispatch-echo'
import { openCodexStructuredSession } from './codex-structured-session-start'
import {
  CodexAcquisitionRegistry,
  type CodexSession,
  type CodexStructuredLaunch
} from './codex-structured-session-state'

async function openLegacyThread(
  failFirstRead = false,
  launchOverrides: Partial<CodexStructuredLaunch> = {},
  configuredProvider = 'openai'
) {
  let reads = 0
  let threadConfig: unknown
  let threadProvider: unknown
  const connection: CodexAppServerConnection = {
    pid: 1,
    closed: false,
    notify() {},
    respond() {},
    respondWithError() {},
    close: async () => true,
    request: async (method, params) => {
      switch (method) {
        case 'initialize':
        case 'skills/extraRoots/set':
          return {}
        case 'config/read':
          reads += 1
          if (failFirstRead && reads === 1) {
            throw new Error('Configuration unavailable')
          }
          return {
            config: {
              model_provider: configuredProvider,
              sandbox_workspace_write: { writable_roots: ['/project'] },
              service_tier: 'flex'
            }
          }
        case 'thread/start':
          threadConfig = params?.config
          threadProvider = params?.modelProvider
          return {
            thread: { id: 'thread', turns: [] },
            modelProvider: params?.modelProvider ?? configuredProvider,
            model: 'model',
            reasoningEffort: 'high'
          }
        case 'thread/resume':
          threadProvider = params?.modelProvider
          return {
            thread: { id: params?.threadId, turns: [] },
            modelProvider: 'saved-provider',
            model: 'model',
            reasoningEffort: 'high'
          }
        case 'skills/list':
          return { data: [] }
        default:
          throw new Error(`Unexpected request: ${method}`)
      }
    }
  }
  const launch: CodexStructuredLaunch = {
    command: '/codex',
    args: [],
    cwd: '/project',
    codexHome: null,
    resumeThreadId: null,
    visuals: {
      folder: '/scratch',
      skill: { skillsRoot: '/plugin/skills', pluginDir: '/plugin' }
    },
    ...launchOverrides
  }
  const acquisitions = new CodexAcquisitionRegistry()
  const { attempt } = acquisitions.start('session')
  attempt.acquisitionGeneration = 'generation'
  const sessions = new Map<string, CodexSession>()
  try {
    await openCodexStructuredSession(
      {
        input: {
          identity: {
            sessionId: 'session',
            workspaceId: 'workspace',
            hostId: 'local',
            agent: 'codex',
            providerHandle: null
          },
          fence: 1,
          spawnToken: 'token'
        },
        deps: { resolveLaunch: async () => launch },
        launch,
        account: undefined,
        sessions,
        acquisitions,
        attempt,
        connection,
        translator: null,
        dispatchEchoes: createCodexDispatchEchoes(),
        subagentExecutions: new CodexSubagentExecutions(),
        setPrimaryThreadId() {},
        forceCloseUnexpected: async () => false
      },
      {
        sessionId: 'session',
        fence: 1,
        acquisitionGeneration: 'generation',
        signal: new AbortController().signal
      }
    )
    return {
      reads,
      threadConfig,
      threadProvider,
      applied: sessions.get('session')?.appliedTurnOptions
    }
  } finally {
    acquisitions.close()
  }
}

// R97, 2026-11-27: the first prompt waited twice for the same config on legacy thread replies.
it('uses one configuration read for writable roots and the legacy service tier', async () => {
  const opened = await openLegacyThread()
  expect(opened.reads).toBe(1)
  expect(opened.threadConfig).toMatchObject({
    'sandbox_workspace_write.writable_roots': ['/project', '/scratch']
  })
  expect(opened.applied).toEqual({ model: 'model', effort: 'high', serviceTier: 'flex' })
})

it('does not replace an unread service tier with a fabricated default', async () => {
  const opened = await openLegacyThread(true)
  expect(opened.reads).toBe(2)
  expect(opened.threadConfig).not.toHaveProperty('sandbox_workspace_write.writable_roots')
  expect(opened.applied?.serviceTier).toBe('flex')
})

// R97, 2026-11-29: HTTPS startup reread provider configuration already read for writable roots.
it.each([
  ['openai', 'dravion_openai_https'],
  [' custom ', ' custom ']
])('reads configuration once while preserving the %s provider', async (provider, expected) => {
  const opened = await openLegacyThread(false, { httpProvider: 'dravion_openai_https' }, provider)
  expect(opened.reads).toBe(1)
  expect(opened.threadProvider).toBe(expected)
  expect(opened.applied).toEqual({ model: 'model', effort: 'high', serviceTier: 'flex' })
})

it('keeps an explicitly selected provider when reusing startup configuration', async () => {
  const opened = await openLegacyThread(false, {
    httpProvider: 'dravion_openai_https',
    modelProvider: 'selected-provider'
  })
  expect(opened.reads).toBe(1)
  expect(opened.threadProvider).toBe('selected-provider')
})

it('does not apply current defaults to a saved thread when reusing startup configuration', async () => {
  const opened = await openLegacyThread(false, {
    httpProvider: 'dravion_openai_https',
    resumeThreadId: 'saved-thread'
  })
  expect(opened.reads).toBe(1)
  expect(opened.threadProvider).toBeUndefined()
  expect(opened.applied).toEqual({ model: 'model', effort: 'high', serviceTier: 'flex' })
})
