import { describe, expect, it } from 'vitest'
import { parseCodeWorkbenchTheme } from './code-workbench-theme'

describe('Code iframe theme boundary', () => {
  it('admits only literal colors for known roles, requiring the canvas and text pair', () => {
    const theme = {
      base: 'dark',
      tokens: {
        '--background': '#142231',
        '--foreground': 'rgb(228, 237, 245)',
        '--accent': 'rgba(255, 255, 255, 0.1)',
        '--unexpected': 'url(https://example.invalid/private)'
      }
    }
    expect(parseCodeWorkbenchTheme(theme)).toEqual({
      base: 'dark',
      tokens: {
        '--background': '#142231',
        '--foreground': 'rgb(228, 237, 245)',
        '--accent': 'rgba(255, 255, 255, 0.1)'
      }
    })
    for (const color of [
      'red; display:none',
      'var(--secret)',
      'url(file:///private)',
      'inherit',
      '0'.repeat(129)
    ]) {
      expect(
        parseCodeWorkbenchTheme({ ...theme, tokens: { ...theme.tokens, '--background': color } })
      ).toBeNull()
    }
    expect(parseCodeWorkbenchTheme({ ...theme, base: 'system' })).toBeNull()
    expect(
      parseCodeWorkbenchTheme({ base: 'dark', tokens: { '--background': '#142231' } })
    ).toBeNull()
    expect(parseCodeWorkbenchTheme(null)).toBeNull()
  })
})
