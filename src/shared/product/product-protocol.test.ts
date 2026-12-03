import { describe, expect, it } from 'vitest'
import { isProductProtocolUrl, LEGACY_PRODUCT_PROTOCOL_SCHEMES, PRODUCT_PROTOCOL_SCHEME } from './product-protocol'

describe('Tavro protocol identity', () => {
  it('uses Tavro for generated links while recognizing old Orca links', () => {
    expect(PRODUCT_PROTOCOL_SCHEME).toBe('tavro')
    expect(LEGACY_PRODUCT_PROTOCOL_SCHEMES).toEqual(['orca'])
    expect(isProductProtocolUrl('tavro://pair?code=abc')).toBe(true)
    expect(isProductProtocolUrl('orca://pair?code=abc')).toBe(true)
    expect(isProductProtocolUrl('https://example.com')).toBe(false)
  })
})
