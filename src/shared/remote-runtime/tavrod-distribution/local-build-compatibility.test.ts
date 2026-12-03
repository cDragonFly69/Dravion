import { describe, expect, it } from 'vitest'
import { LOCAL_BUILD_COMPATIBILITY_CONTRACT } from './local-build-compatibility-contract'
import { parseLocalBuildCompatibility } from './local-build-compatibility'

const validRecord = {
  ...LOCAL_BUILD_COMPATIBILITY_CONTRACT,
  buildId: 'build-1',
  version: '1.0.0',
  commit: 'a'.repeat(40),
  platform: 'darwin',
  architecture: 'arm64'
} as const

describe('local build app identity', () => {
  it('accepts a Tavro artifact and rejects an Orca identity', () => {
    expect(parseLocalBuildCompatibility(validRecord).appId).toBe('com.stablyai.tavro')
    expect(() =>
      parseLocalBuildCompatibility({ ...validRecord, appId: 'com.stablyai.orca' })
    ).toThrow('The selected build has invalid compatibility metadata.')
  })
})
