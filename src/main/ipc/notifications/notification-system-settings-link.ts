import { shell } from 'electron'
import { MACOS_PRODUCT_BUNDLE_ID } from '../../../shared/product/macos-app-identity'
const MACOS_NOTIFICATION_SETTINGS_URL =
  'x-apple.systempreferences:com.apple.Notifications-Settings.extension'

export function getMacNotificationSettingsUrl(env: NodeJS.ProcessEnv = process.env): string {
  const bundleId = env.TAVRO_DEV_MACOS_BUNDLE_ID ?? MACOS_PRODUCT_BUNDLE_ID
  return `${MACOS_NOTIFICATION_SETTINGS_URL}?id=${encodeURIComponent(bundleId)}`
}

export function openNotificationSystemSettings(): void {
  if (process.platform === 'darwin') {
    void shell.openExternal(getMacNotificationSettingsUrl())
  } else if (process.platform === 'win32') {
    void shell.openExternal('ms-settings:notifications')
  }
}
