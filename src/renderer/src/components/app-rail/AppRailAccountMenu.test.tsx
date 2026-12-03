import { describe, expect, it } from 'vitest'
import type { TavroProfileCloudSummary } from '../../../../shared/tavro-profiles/tavro-profiles'
import { appRailAccount } from './AppRailAccountMenu'

const CLOUD: TavroProfileCloudSummary = {
  cloudProfileId: 'c1',
  userId: 'u1',
  email: 'alex@example.com',
  displayName: 'Alex Chen',
  linkedAt: 1
}

describe('appRailAccount', () => {
  it('prefers the display name, then the email, then the fallback', () => {
    expect(appRailAccount(CLOUD, 'Tavro account')).toEqual({
      name: 'Alex Chen',
      email: 'alex@example.com',
      initial: 'A'
    })
    expect(appRailAccount({ ...CLOUD, displayName: '  ' }, 'Tavro account').name).toBe(
      'alex@example.com'
    )
    expect(appRailAccount(undefined, 'Tavro account')).toEqual({
      name: 'Tavro account',
      email: undefined,
      initial: 'T'
    })
  })
})
