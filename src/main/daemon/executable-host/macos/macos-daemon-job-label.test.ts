import { describe, expect, it } from 'vitest'
import { legacyMacDaemonJobLabel, macDaemonJobLabel } from './macos-daemon-job-label'

describe('macOS terminal daemon launchd identity', () => {
  it('uses Tavro for new jobs while deriving the matching Orca upgrade label', () => {
    const current = macDaemonJobLabel('/tmp/tavro-profile', 63)
    const legacy = legacyMacDaemonJobLabel('/tmp/tavro-profile', 63)

    expect(current).toMatch(/^com\.stablyai\.tavro\.terminal\.[0-9a-f]{16}\.v63$/)
    expect(legacy.replace('com.stablyai.orca', 'com.stablyai.tavro')).toBe(current)
  })
})
