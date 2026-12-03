import { cleanCloudServiceOrigin } from '../network/cloud-service-url'

export function tavroCloudOrigin(
  value: string | undefined,
  allowLoopbackHttp = false
): string | null {
  const origin = cleanCloudServiceOrigin(value, allowLoopbackHttp)
  if (!origin) {
    return null
  }
  const hostname = new URL(origin).hostname.toLowerCase().replace(/\.$/, '')
  return /(?:^|\.)(?:onorca|orca)\.dev$/.test(hostname) ? null : origin
}
