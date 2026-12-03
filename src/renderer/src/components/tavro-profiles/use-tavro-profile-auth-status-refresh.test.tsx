// @vitest-environment happy-dom

import { StrictMode, type PropsWithChildren } from 'react'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { TavroProfileAuthStatus } from '../../../../shared/tavro-profiles/tavro-profiles'
import { useTavroProfileAuthStatusRefresh } from './use-tavro-profile-auth-status-refresh'

const actions = vi.hoisted(() => ({
  fetchTavroProfileAuthStatus: vi.fn<() => Promise<TavroProfileAuthStatus | null>>(),
  refreshCurrentTavroProfileAuth: vi.fn(async () => null)
}))
vi.mock('../../store/index', () => ({
  useAppStore: (select: (state: typeof actions) => unknown) => select(actions)
}))

const connected: TavroProfileAuthStatus = {
  activeProfileId: 'test-profile',
  configured: true,
  state: 'connected',
  persistence: 'encrypted',
  cloud: {
    cloudProfileId: 'test-cloud',
    userId: 'test-user',
    displayName: 'Alex',
    email: 'alex@example.test',
    linkedAt: 1
  }
}

beforeEach(() => actions.fetchTavroProfileAuthStatus.mockResolvedValue(connected))
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

it('refreshes an existing login on opening the account page once, including Strict Mode', async () => {
  const wrapper = ({ children }: PropsWithChildren) => <StrictMode>{children}</StrictMode>
  const { rerender } = renderHook(() => useTavroProfileAuthStatusRefresh({ refreshProfile: true }), {
    wrapper
  })
  await waitFor(() => expect(actions.refreshCurrentTavroProfileAuth).toHaveBeenCalledTimes(1))
  rerender()
  expect(actions.refreshCurrentTavroProfileAuth).toHaveBeenCalledTimes(1)
})

it.each(['local', 'unconfigured', 'reconnect-required'] as const)(
  'does not call the cloud for %s accounts',
  async (state) => {
    actions.fetchTavroProfileAuthStatus.mockResolvedValue({ ...connected, state })
    renderHook(() => useTavroProfileAuthStatusRefresh({ refreshProfile: true }))
    await act(async () => {})
    expect(actions.refreshCurrentTavroProfileAuth).not.toHaveBeenCalled()
  }
)

it('keeps the existing local-only check for other surfaces', async () => {
  renderHook(() => useTavroProfileAuthStatusRefresh())
  await act(async () => {})
  expect(actions.fetchTavroProfileAuthStatus).toHaveBeenCalled()
  expect(actions.refreshCurrentTavroProfileAuth).not.toHaveBeenCalled()
})

it('does not start a request after leaving the account page while local auth is loading', async () => {
  let resolve!: (auth: TavroProfileAuthStatus) => void
  actions.fetchTavroProfileAuthStatus.mockReturnValue(
    new Promise((done) => {
      resolve = done
    })
  )
  const { unmount } = renderHook(() => useTavroProfileAuthStatusRefresh({ refreshProfile: true }))
  unmount()
  await act(async () => resolve(connected))
  expect(actions.refreshCurrentTavroProfileAuth).not.toHaveBeenCalled()
})
