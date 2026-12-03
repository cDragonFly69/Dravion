import { ShortcutKeyCombo } from '../../ui/ShortcutKeyCombo'
import type { ShortcutKeyComboDetails } from '@/lib/keyboard/useShortcutLabel'
import icon from '../../../../../../resources/icon.png'
import productIdentity from '../../../../../shared/product/product-identity.json'
import { useTranslate } from '@/i18n/use-translate'

export type LandingShortcutItem = {
  id: string
  shortcut: ShortcutKeyComboDetails
  action: string
}

export function LandingBrand({ hasProjects }: { hasProjects: boolean }): React.JSX.Element {
  const t = useTranslate()
  return (
    <header className="flex items-center gap-4">
      <img src={icon} alt="" aria-hidden className="size-20 shrink-0" />
      <div className="min-w-0 space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          {productIdentity.name}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {hasProjects
            ? t(
                'auto.components.Landing.resumeHint',
                'Continue from the sidebar, or start a new workspace.'
              )
            : t('auto.components.Landing.cd21242762', 'Add a project to get started.')}
        </p>
      </div>
    </header>
  )
}

export function LandingShortcutList({
  shortcuts
}: {
  shortcuts: readonly LandingShortcutItem[]
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <section
      aria-labelledby="landing-shortcuts-heading"
      className="min-w-0 border-t border-border pt-6 @2xl:border-t-0 @2xl:border-l @2xl:pt-0 @2xl:pl-10"
    >
      <h2 id="landing-shortcuts-heading" className="mb-4 text-sm font-medium text-foreground">
        {t('auto.components.Landing.shortcuts', 'Keyboard shortcuts')}
      </h2>
      <dl className="space-y-4">
        {shortcuts.map((shortcut) => (
          <div key={shortcut.id} className="grid grid-cols-[1fr_auto] items-center gap-3">
            <dt className="text-sm text-muted-foreground">{shortcut.action}</dt>
            <dd>
              <ShortcutKeyCombo
                keys={shortcut.shortcut.keys}
                doubleTap={shortcut.shortcut.doubleTap}
              />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
