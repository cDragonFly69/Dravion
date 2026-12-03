export type DropIndicator = 'left' | 'right' | null

// Use a visible blue insertion cue above tab borders without changing layout.
export function getDropIndicatorClasses(dropIndicator: DropIndicator): string {
  if (dropIndicator === 'left') {
    return "before:absolute before:inset-y-0 before:left-0 before:w-[2px] before:bg-blue-500 before:z-10 before:content-['']"
  }
  if (dropIndicator === 'right') {
    return "after:absolute after:inset-y-0 after:right-0 after:w-[2px] after:bg-blue-500 after:z-10 after:content-['']"
  }
  return ''
}

// Floating capsule tabs express focus via surface elevation and border instead of a bottom bar.
export const ACTIVE_TAB_INDICATOR_CLASSES = 'pointer-events-none hidden'

export function getTabRootStateClasses(isActive: boolean): string {
  return isActive
    ? 'bg-background text-tab-active-foreground font-medium border-border/80 shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-card dark:border-border/90 dark:shadow-[0_1px_3px_rgba(0,0,0,0.32)]'
    : 'bg-transparent text-tab-inactive-foreground border-transparent hover:bg-foreground/[0.05] hover:text-tab-active-foreground dark:hover:bg-foreground/[0.06]'
}

export function getTabStripBorderClasses(
  _hasTabsToRight: boolean,
  _options?: { includeTopBorder?: boolean }
): string {
  return 'rounded-lg border transition-[background-color,border-color,color,box-shadow] duration-150'
}
