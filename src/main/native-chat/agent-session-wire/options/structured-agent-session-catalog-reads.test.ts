import { expect, test, vi } from 'vitest'
import { createStructuredAgentSessionCatalogReads } from './structured-agent-session-catalog-reads'

test.each(['claude', 'codex'])(
  'an API-bound %s chat does not inherit the native account sign-in verdict',
  async (agent) => {
    const captureRead = vi.fn(() => {
      throw new Error('native catalog must not be probed')
    })
    const read = createStructuredAgentSessionCatalogReads(
      () =>
        ({
          deps: {
            store: { getRecord: () => ({ provider: agent, ccSwitch: { route: { app: agent } } }) },
            modelCatalog: { captureRead }
          },
          serialize: vi.fn(),
          scopeOwned: vi.fn()
        }) as unknown as ReturnType<Parameters<typeof createStructuredAgentSessionCatalogReads>[0]>
    )
    await expect(read({ agent, sessionId: 'api-chat' })).resolves.toEqual({ origin: 'unknown' })
    expect(captureRead).not.toHaveBeenCalled()
  }
)

test.each([undefined, { source: 'official' }])(
  'native and official chats still consult their own account catalog',
  async (ccSwitch) => {
    const captureRead = vi.fn(() => {
      throw new Error('native catalog consulted')
    })
    const read = createStructuredAgentSessionCatalogReads(
      () =>
        ({
          deps: {
            store: { getRecord: () => ({ provider: 'claude', ccSwitch }) },
            modelCatalog: { captureRead }
          },
          serialize: vi.fn(),
          scopeOwned: vi.fn()
        }) as unknown as ReturnType<Parameters<typeof createStructuredAgentSessionCatalogReads>[0]>
    )
    await expect(read({ agent: 'claude', sessionId: 'native-chat' })).rejects.toThrow(
      'native catalog consulted'
    )
    expect(captureRead).toHaveBeenCalledOnce()
  }
)
