import { describe, expect, it } from 'vitest'
import { readTavroPushPayload } from './push-payload'

describe('Tavro push payload migration', () => {
  it('reads the previous custom APNs key while new pushes move to Tavro', () => {
    expect(readTavroPushPayload({ orca: { hostFingerprint: 'host-1', notificationSeq: '7' } })).toMatchObject({
      hostFingerprint: 'host-1',
      notificationSeq: 7
    })
  })
})
