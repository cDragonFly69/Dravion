export const CODE_WORKBENCH_THEME_CHANNEL = 'dravion:code-workbench-theme'

// Read only the native workbench's public color roles, never arbitrary CSS or page content.
export const CODE_WORKBENCH_THEME_COLORS = {
  '--background': '--vscode-editor-background',
  '--editor-surface': '--vscode-editor-background',
  '--foreground': '--vscode-editor-foreground',
  '--card': '--vscode-sideBar-background',
  '--card-foreground': '--vscode-sideBar-foreground',
  '--popover': '--vscode-menu-background',
  '--popover-foreground': '--vscode-menu-foreground',
  '--primary': '--vscode-button-background',
  '--primary-foreground': '--vscode-button-foreground',
  '--secondary': '--vscode-button-secondaryBackground',
  '--secondary-foreground': '--vscode-button-secondaryForeground',
  '--muted-foreground': '--vscode-descriptionForeground',
  '--accent': '--vscode-toolbar-hoverBackground',
  '--border': '--vscode-panel-border',
  '--input': '--vscode-input-background',
  '--ring': '--vscode-focusBorder',
  '--sidebar': '--vscode-sideBar-background',
  '--sidebar-foreground': '--vscode-sideBar-foreground',
  '--tab-bar': '--vscode-editorGroupHeader-tabsBackground',
  '--tab-active': '--vscode-tab-activeBackground',
  '--tab-active-foreground': '--vscode-tab-activeForeground',
  '--tab-inactive': '--vscode-tab-inactiveBackground',
  '--tab-inactive-foreground': '--vscode-tab-inactiveForeground',
  '--text-link': '--vscode-textLink-foreground',
  '--editor-selection': '--vscode-editor-selectionBackground'
} as const

export type CodeWorkbenchTheme = {
  base: 'light' | 'dark'
  tokens: Record<string, string>
}

const COLOR_VALUE = /^(?:#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|rgba?\([\d.,%\s/]+\))$/i

/** The iframe can supply bounded literal colors, never CSS declarations or inherited values. */
export function parseCodeWorkbenchTheme(value: unknown): CodeWorkbenchTheme | null {
  if (!value || typeof value !== 'object' || !('base' in value) || !('tokens' in value)) {
    return null
  }
  if (
    (value.base !== 'light' && value.base !== 'dark') ||
    !value.tokens ||
    typeof value.tokens !== 'object' ||
    Array.isArray(value.tokens)
  ) {
    return null
  }
  const tokens: Record<string, string> = {}
  const incoming: Record<string, unknown> = Object.fromEntries(Object.entries(value.tokens))
  for (const token of Object.keys(CODE_WORKBENCH_THEME_COLORS)) {
    const color = incoming[token]
    if (color === undefined) {
      continue
    }
    if (typeof color !== 'string' || color.length > 128 || !COLOR_VALUE.test(color)) {
      return null
    }
    tokens[token] = color
  }
  return tokens['--background'] && tokens['--foreground'] ? { base: value.base, tokens } : null
}
