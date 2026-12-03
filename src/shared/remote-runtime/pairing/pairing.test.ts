import { describe, expect, it } from 'vitest'
import { decodePairingOffer, encodePairingOffer, parsePairingCode } from './pairing'

const offer = {
  v: 2 as const,
  endpoint: 'ws://localhost:43120',
  deviceToken: 'device-token',
  publicKeyB64: 'public-key'
}

describe('pairing protocol identity migration', () => {
  it('generates Tavro links and still decodes old Tavro links', () => {
    const link = encodePairingOffer(offer)

    expect(link.startsWith('tavro://pair?code=')).toBe(true)
    expect(parsePairingCode(link)).toEqual(offer)
    expect(parsePairingCode(link.replace('tavro://', 'orca://'))).toEqual(offer)
    expect(decodePairingOffer(link.replace('tavro://', 'orca://'))).toEqual(offer)
  })
})
