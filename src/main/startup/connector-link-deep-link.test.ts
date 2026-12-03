import { describe, expect, it } from 'vitest'
import { formatConnectorLinkDeepLink, parseConnectorLinkDeepLink } from './connector-link-deep-link'

describe('connector callback links', () => {
  const token = 'A'.repeat(43)

  it('formats the Tavro scheme and reads the legacy Tavro scheme', () => {
    expect(formatConnectorLinkDeepLink({ source: 'github', token })).toBe(
      `tavro://github/link?t=${token}`
    )
    expect(parseConnectorLinkDeepLink(`tavro://github/link?t=${token}`)).toEqual({
      source: 'github',
      token
    })
    expect(parseConnectorLinkDeepLink(`orca://github/link?t=${token}`)).toEqual({
      source: 'github',
      token
    })
  })
})
