// @vitest-environment happy-dom

import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { TavroAccountHeader } from '../settings/accounts/tavro/TavroAccountSettingsPane'
import { TavroProfileAvatar } from './TavroProfileAvatar'

afterEach(cleanup)

const firstAvatar = 'https://avatars.githubusercontent.com/u/1?v=4'
const nextAvatar = 'https://avatars.githubusercontent.com/u/2?v=4'

function AccountSurfaces({
  avatarUrl,
  connected = true
}: {
  avatarUrl?: string
  connected?: boolean
}) {
  return (
    <>
      {connected && <TavroProfileAvatar name="Alex Chen" avatarUrl={avatarUrl} className="size-8" />}
      <TavroAccountHeader
        name="Alex Chen"
        connected={connected}
        avatarUrl={avatarUrl}
        line="alex@example.test"
      >
        <button type="button">Account action</button>
      </TavroAccountHeader>
    </>
  )
}

it('fills a legacy account on both surfaces, follows profile changes and clears on sign-out', () => {
  const { container, rerender } = render(<AccountSurfaces />)
  expect(container.querySelectorAll('img')).toHaveLength(0)
  rerender(<AccountSurfaces avatarUrl={firstAvatar} />)
  expect([...container.querySelectorAll('img')].map((image) => image.src)).toEqual([
    firstAvatar,
    firstAvatar
  ])
  rerender(<AccountSurfaces avatarUrl={nextAvatar} />)
  expect([...container.querySelectorAll('img')].map((image) => image.src)).toEqual([
    nextAvatar,
    nextAvatar
  ])
  rerender(<AccountSurfaces avatarUrl={nextAvatar} connected={false} />)
  expect(container.querySelectorAll('img')).toHaveLength(0)
})

it('shows the same initial after image failure and retries when the profile supplies a new image', () => {
  const { container, rerender } = render(<AccountSurfaces avatarUrl={firstAvatar} />)
  for (const image of container.querySelectorAll('img')) {
    fireEvent.error(image)
  }
  expect(container.querySelectorAll('img')).toHaveLength(0)
  expect(
    [...container.querySelectorAll('span[aria-hidden]')].map((span) => span.textContent)
  ).toEqual(['A', 'A'])
  rerender(<AccountSurfaces avatarUrl={nextAvatar} />)
  expect(container.querySelectorAll('img')).toHaveLength(2)
})

it.each([
  undefined,
  '',
  'http://example.test/avatar',
  'https://token@example.test/avatar',
  'file:///avatar.png'
])('does not infer a GitHub login or request an invalid avatar (%s)', (avatarUrl) => {
  const { container } = render(<AccountSurfaces avatarUrl={avatarUrl} />)
  expect(container.querySelectorAll('img')).toHaveLength(0)
})
