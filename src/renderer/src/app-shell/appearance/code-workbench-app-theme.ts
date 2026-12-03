import type { CodeWorkbenchTheme } from '../../../../shared/code-workbench/code-workbench-theme'
import { completePluginAppThemeTokens } from '../../../../shared/plugins/artifacts/plugin-theme-artifact'
import type { PluginThemeTokenColorRule } from '../../../../shared/plugins/artifacts/plugin-theme-artifact'
import { hashThemeContent } from '../../lib/editor/appearance/plugin-monaco-theme'
import type { AppThemePaint } from './document-theme'
import { browserColorProbe } from './plugin-theme-tokens'
import { over, readableOn, rgbaToHex } from '../../../../shared/color/rgba-contrast'

export type CodeWorkbenchAppTheme = AppThemePaint & { tokenColors: PluginThemeTokenColorRule[] }

export function codeWorkbenchAppTheme(theme: CodeWorkbenchTheme): CodeWorkbenchAppTheme {
  const tokens = completePluginAppThemeTokens(theme.tokens)
  const background = browserColorProbe(tokens['--background'])
  const foreground = browserColorProbe(tokens['--foreground'])
  if (background && foreground) {
    const surfaces = [
      '--background',
      '--card',
      '--popover',
      '--input',
      '--accent',
      '--secondary'
    ].flatMap((key) => {
      const color = browserColorProbe(tokens[key])
      return color ? [over(color, background)] : []
    })
    // Keep the native canvas even for dim themes; reuse the app's existing contrast correction.
    for (const key of ['--foreground', '--muted-foreground']) {
      const color = browserColorProbe(tokens[key]) ?? foreground
      tokens[key] = rgbaToHex(readableOn(color, surfaces, theme.base === 'light', 4.5))
    }
  }
  return {
    id: 'dravion:active-code-workbench',
    revision: hashThemeContent(JSON.stringify(theme)),
    base: theme.base,
    tokens,
    tokenColors: []
  }
}
