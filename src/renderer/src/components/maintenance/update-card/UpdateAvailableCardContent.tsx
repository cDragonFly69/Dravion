import { Download, X } from 'lucide-react'
import { Button } from '../../ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'

/** A package manager owns this install: the release is real but Tavro can never apply it here. */
function ExternallyManagedNote(): React.JSX.Element {
  const t = useTranslate()
  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      {t(
        'auto.components.UpdateCard.7f1a4c9e02',
        'Your system package manager installed Tavro, so update it from there — Tavro cannot install this release itself.'
      )}
    </p>
  )
}

export function UpdateAvailableCardContent({
  version,
  releaseUrl,
  onUpdate,
  onClose,
  externallyManaged = false
}: {
  version: string
  releaseUrl?: string
  onUpdate: () => void
  onClose: () => void
  externallyManaged?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex items-center gap-2.5 p-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
        <Download className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-semibold">
          {t('auto.components.UpdateCard.05ad78a6d1', 'Tavro v{{value0}} is ready.', {
            value0: version
          })}
        </h3>
        {externallyManaged ? (
          <ExternallyManagedNote />
        ) : releaseUrl ? (
          <button
            type="button"
            className="mt-0.5 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
            onClick={(event) => openAppHttpLink(releaseUrl, { event })}
          >
            {t('auto.components.UpdateCard.44324ef542', 'Release notes')}
          </button>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {!externallyManaged ? (
          <Button variant="default" size="sm" onClick={onUpdate}>
            {t('auto.components.UpdateCard.ec8fe71cfc', 'Update')}
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="icon-sm"
          className="shrink-0"
          onClick={onClose}
          aria-label={t('auto.components.UpdateCard.318d3b4bc7', 'Dismiss update')}
        >
          <X className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}
