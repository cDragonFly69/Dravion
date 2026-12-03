import { X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'

export function SortableTabCloseButton({
  tabTitle,
  isActive,
  onClose
}: {
  tabTitle: string
  isActive: boolean
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <button
      className={cn(
        'icon-control relative z-10 flex size-5 items-center justify-center rounded-md shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
        isActive
          ? 'text-muted-foreground/70 hover:text-foreground hover:bg-foreground/[0.08] focus-visible:text-foreground focus-visible:bg-foreground/[0.08]'
          : 'text-transparent group-hover:text-muted-foreground hover:!text-foreground hover:!bg-foreground/[0.08] focus-visible:!text-foreground focus-visible:!bg-foreground/[0.08]'
      )}
      // Why: stable accessible name lets E2E drive the real close path instead of calling the store.
      aria-label={t('auto.components.tab.bar.SortableTab.6df69d9388', 'Close tab {{value0}}', {
        value0: tabTitle
      })}
      type="button"
      data-tab-close-button="true"
      onPointerDown={(e) => {
        if (e.button === 0) {
          e.stopPropagation()
        }
      }}
      onMouseDown={(e) => {
        if (e.button === 0) {
          e.stopPropagation()
        }
      }}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onClose()
      }}
    >
      <X className="size-3.5" />
    </button>
  )
}
