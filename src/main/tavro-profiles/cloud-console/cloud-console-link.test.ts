import { describe, expect, it } from 'vitest'
import { acceptedTicketUrl, cloudConsoleOrigin } from './cloud-console-link'

it('keeps installed console sign-in on the Tavro deployment and rejects inherited Orca settings', () => {
  const config = { apiBaseUrl: 'https://login.tavro.example.test' }
  const legacy = { TAVRO_CLOUD_CONSOLE_URL: 'https://console.orca.dev' }
  const local = { TAVRO_CLOUD_CONSOLE_URL: 'http://127.0.0.1:4200' }
  const staging = { TAVRO_CLOUD_CONSOLE_URL: 'https://staging.tavro.example.test' }

  expect(cloudConsoleOrigin(config, legacy, false)).toBe(config.apiBaseUrl)
  expect(cloudConsoleOrigin(config, staging, false)).toBe(config.apiBaseUrl)
  expect(cloudConsoleOrigin(config, legacy, true)).toBe(config.apiBaseUrl)
  expect(cloudConsoleOrigin(config, local, true)).toBe(local.TAVRO_CLOUD_CONSOLE_URL)
})

describe('acceptedTicketUrl', () => {
  const allowed = ['https://console.example.test', 'https://login.example.test']

  it('opens a ticket URL only on an allowed origin, without credentials, over http(s)', () => {
    const ticket = 'https://console.example.test/console/ticket?t=abc'
    expect(acceptedTicketUrl(ticket, allowed)).toBe(ticket)
    expect(acceptedTicketUrl('https://console.example.test.evil.test/console', allowed)).toBeNull()
    expect(
      acceptedTicketUrl('https://evil.test/?u=https://console.example.test', allowed)
    ).toBeNull()
    expect(acceptedTicketUrl('https://user:pw@console.example.test/console', allowed)).toBeNull()
    expect(acceptedTicketUrl('http://console.example.test/console', allowed)).toBeNull()
    expect(acceptedTicketUrl('https://console.orca.dev/console', allowed)).toBeNull()
    expect(acceptedTicketUrl('javascript:alert(1)', allowed)).toBeNull()
    expect(acceptedTicketUrl('file:///etc/passwd', allowed)).toBeNull()
    expect(acceptedTicketUrl({ url: ticket }, allowed)).toBeNull()
    expect(acceptedTicketUrl('not a url', allowed)).toBeNull()
  })
})
