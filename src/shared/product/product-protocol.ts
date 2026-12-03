import productIdentity from './product-identity.json'

export const PRODUCT_PROTOCOL_SCHEME = productIdentity.compatibility.protocolScheme
export const LEGACY_PRODUCT_PROTOCOL_SCHEMES = [
  productIdentity.compatibility.legacyProtocolScheme
] as const

export function isProductProtocolUrl(value: string): boolean {
  try {
    const protocol = new URL(value.trim()).protocol.slice(0, -1).toLowerCase()
    return (
      protocol === PRODUCT_PROTOCOL_SCHEME ||
      LEGACY_PRODUCT_PROTOCOL_SCHEMES.some((legacyScheme) => protocol === legacyScheme)
    )
  } catch {
    return false
  }
}
