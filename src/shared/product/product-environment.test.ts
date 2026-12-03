import { describe, expect, it } from 'vitest'
import {
  applyProductEnvironmentAliases,
  withProductEnvironmentAliases
} from './product-environment'

describe('Tavro environment migration', () => {
  it('prefers Tavro values and drops legacy names from child environments', () => {
    expect(
      withProductEnvironmentAliases({
        TAVRO_USER_DATA_PATH: '/new/profile',
        ORCA_USER_DATA_PATH: '/old/profile'
      })
    ).toEqual({
      TAVRO_USER_DATA_PATH: '/new/profile'
    })
  })

  it('maps legacy inputs to the current namespace and can adapt process environments', () => {
    const environment = { ORCA_STARTUP_DIAGNOSTICS: '1' }

    applyProductEnvironmentAliases(environment)

    expect(environment).toEqual({
      TAVRO_STARTUP_DIAGNOSTICS: '1'
    })
  })

  it('uses a legacy input when the current value is explicitly empty', () => {
    expect(
      withProductEnvironmentAliases({ TAVRO_USER_DATA_PATH: '', ORCA_USER_DATA_PATH: '/old' })
    ).toEqual({ TAVRO_USER_DATA_PATH: '/old' })
  })
})
