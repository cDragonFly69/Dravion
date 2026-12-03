import { describe, expect, it } from 'vitest'
import { getPreReadyMacAppName } from './dev-instance-identity'

describe('pre-ready application name', () => {
  it('keeps the legacy macOS safeStorage service for packaged Tavro data', () => {
    expect(getPreReadyMacAppName({ isDev: false }, 'darwin')).toBe('orca')
  })

  it('keeps development encryption separate from production', () => {
    expect(getPreReadyMacAppName({ isDev: true }, 'darwin')).toBe('Dravion Dev')
  })

  it('does not override non-macOS application identity before ready', () => {
    expect(getPreReadyMacAppName({ isDev: false }, 'win32')).toBeNull()
  })
})
