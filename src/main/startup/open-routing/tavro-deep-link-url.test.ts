import { describe, expect, it, vi } from 'vitest'
import { isRoutedTavroDeepLink } from './tavro-deep-link-url'
import { registerTavroProtocolClient } from './tavro-protocol-registration'

describe('Tavro deep links', () => {
  it('claims new and old plugin links but leaves unrelated protocols alone', () => {
    expect(isRoutedTavroDeepLink('tavro://plugins/publisher.plugin')).toBe(true)
    expect(isRoutedTavroDeepLink('orca://plugins/publisher.plugin')).toBe(true)
    expect(isRoutedTavroDeepLink('other://plugins/publisher.plugin')).toBe(false)
  })

  it('registers both schemes for packaged Windows launches', () => {
    const app = {
      isPackaged: true,
      isDefaultProtocolClient: vi.fn(() => false),
      setAsDefaultProtocolClient: vi.fn(() => true)
    }

    expect(
      registerTavroProtocolClient(app, { platform: 'win32', desktopLaunch: true })
    ).toBe(true)
    expect(app.setAsDefaultProtocolClient.mock.calls).toEqual([['tavro'], ['orca']])
  })
})
