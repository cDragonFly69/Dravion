import productIdentity from './product-identity.json'

export const MACOS_PRODUCT_BUNDLE_ID = productIdentity.compatibility.macBundleId
export const MACOS_LEGACY_PRODUCT_BUNDLE_ID = productIdentity.compatibility.legacyMacBundleId
export const MACOS_PRODUCT_BUNDLE_IDS = [
  MACOS_PRODUCT_BUNDLE_ID,
  MACOS_LEGACY_PRODUCT_BUNDLE_ID
] as const

const MACOS_TCC_RESPONSIBLE_IDENTIFIERS = new Set([
  ...MACOS_PRODUCT_BUNDLE_IDS.flatMap((bundleId) => [bundleId, `${bundleId}.helper`]),
  `${MACOS_PRODUCT_BUNDLE_ID}.dev`,
  `${MACOS_PRODUCT_BUNDLE_ID}.dev.helper`,
  `${MACOS_LEGACY_PRODUCT_BUNDLE_ID}.dev`,
  `${MACOS_LEGACY_PRODUCT_BUNDLE_ID}.dev.helper`,
  `${MACOS_LEGACY_PRODUCT_BUNDLE_ID}.local`,
  `${MACOS_LEGACY_PRODUCT_BUNDLE_ID}.local.helper`
])

export function isMacProductPreferencesDomain(domain: string): boolean {
  return MACOS_PRODUCT_BUNDLE_IDS.some(
    (bundleId) => domain === bundleId || domain.startsWith(`${bundleId}.`)
  )
}

export function isMacTccResponsibleIdentifier(identifier: string): boolean {
  return MACOS_TCC_RESPONSIBLE_IDENTIFIERS.has(identifier)
}
