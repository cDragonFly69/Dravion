import { describe, expect, it } from 'vitest'
import { getMacNotificationSettingsUrl } from './notification-system-settings-link'

describe('macOS notification settings URL', () => {
  it('targets Tavro’s registered bundle ID for packaged builds', () => {
    expect(getMacNotificationSettingsUrl({})).toBe(
      'x-apple.systempreferences:com.apple.Notifications-Settings.extension?id=com.stablyai.tavro'
    )
  })

  it('retains the explicit development bundle override', () => {
    expect(getMacNotificationSettingsUrl({ TAVRO_DEV_MACOS_BUNDLE_ID: 'com.example.dev' })).toBe(
      'x-apple.systempreferences:com.apple.Notifications-Settings.extension?id=com.example.dev'
    )
  })
})
