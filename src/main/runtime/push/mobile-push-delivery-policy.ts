export type MobilePushDeliveryMode = 'full' | 'disabled'

export function readMobilePushDeliveryMode(): MobilePushDeliveryMode {
  const value = process.env.TAVRO_MOBILE_PUSH_MODE?.trim().toLowerCase()
  if (!value || value === 'full') {
    return 'full'
  }
  if (value === 'disabled') {
    return 'disabled'
  }
  console.warn('[push] Invalid TAVRO_MOBILE_PUSH_MODE; push delivery disabled')
  return 'disabled'
}
