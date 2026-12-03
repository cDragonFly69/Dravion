import { describe, expect, it } from 'vitest'
import { parseCodeConversationSlot } from './code-conversation-slot'

describe('native conversation view boundary', () => {
  it('accepts a finite view inside Code and rejects rectangles outside its viewport', () => {
    const viewport = { width: 1440, height: 900 }
    const slot = { x: 1000, y: 36, width: 440, height: 840, visible: true, resizing: false }
    expect(parseCodeConversationSlot(slot, viewport)).toEqual(slot)
    expect(parseCodeConversationSlot({ ...slot, resizing: true }, viewport)).toEqual({
      ...slot,
      resizing: true
    })
    for (const invalid of [
      null,
      {},
      { ...slot, x: -1 },
      { ...slot, y: Infinity },
      { ...slot, width: 600 },
      { ...slot, height: 900 },
      { ...slot, width: 0 },
      { ...slot, x: '1000' },
      { ...slot, visible: 'true' },
      { ...slot, resizing: 'false' },
      { ...slot, resizing: undefined }
    ]) {
      expect(parseCodeConversationSlot(invalid, viewport)).toBeNull()
    }
  })
})
