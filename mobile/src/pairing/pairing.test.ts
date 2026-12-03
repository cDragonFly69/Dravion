import { describe, expect, it } from 'vitest'
import { extractPairingCodeFromUrl, parsePairingCode } from './pairing'

describe('mobile pairing links', () => {
  it('accepts Tavro links and legacy Tavro links', () => {
    expect(extractPairingCodeFromUrl('tavro://pair?code=abc123')).toBe('abc123')
    expect(extractPairingCodeFromUrl('orca://pair?code=abc123')).toBe('abc123')
  })

  it('parses either scheme when pasted with a pairing payload', () => {
    const payload = btoa(
      JSON.stringify({
        v: 2,
        endpoint: 'ws://127.0.0.1:7777',
        deviceToken: 'device-token',
        publicKeyB64: btoa('public-key')
      })
    )
    const encodedPayload = payload.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

    expect(parsePairingCode(`tavro://pair?code=${encodedPayload}`)).not.toBeNull()
    expect(parsePairingCode(`orca://pair?code=${encodedPayload}`)).not.toBeNull()
  })
})
