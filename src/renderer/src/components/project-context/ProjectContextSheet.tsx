import { useId, useMemo } from 'react'
import { Loader2, RefreshCw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { useTranslate } from '@/i18n/use-translate'
import type { Repo } from '../../../../shared/repository/repo-types'
import { ProjectContextEntries } from './ProjectContextEntries'
import { projectContextHostLabel } from './project-context-labels'
import {
  projectContextRepoKey,
  projectContextTargetKey,
  resolveProjectContextTarget,
  type ProjectContextTarget
} from './project-context-target'
import { useProjectContext } from './use-project-context'

export function ProjectContextSheet({
  repo,
  open,
  onOpenChange
}: {
  repo: Repo
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const t = useTranslate()
  const resolution = useMemo(() => resolveProjectContextTarget(repo), [repo])

  return (
    <Sheet open={open} onOpenChange={onOpenChange} modal={false}>
      <SheetContent
        showCloseButton={false}
        className="w-full max-w-full overflow-hidden sm:max-w-xl"
      >
        <div className="shrink-0 border-b border-border">
          <SheetHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <SheetTitle>{t('projectContext.title', 'Project context')}</SheetTitle>
                <p className="break-words text-sm text-foreground">{repo.displayName}</p>
              </div>
              <SheetClose asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  aria-label={t('projectContext.close', 'Close project context')}
                >
                  <X className="size-4" />
                </Button>
              </SheetClose>
            </div>
            <SheetDescription>
              {t(
                'projectContext.description',
                'Shared requirements, decisions and evidence for agents in this project.'
              )}
            </SheetDescription>
            <p className="break-words text-xs text-muted-foreground">
              {projectContextHostLabel(repo, t)}
            </p>
            <p className="break-all font-mono text-xs text-muted-foreground">{repo.path}</p>
          </SheetHeader>
        </div>
        {open &&
          (resolution.ok ? (
            <ProjectContextContent
              key={projectContextTargetKey(resolution.value)}
              context={resolution.value}
            />
          ) : (
            <div
              key={projectContextRepoKey(repo)}
              role="alert"
              className="m-4 rounded-lg border border-destructive/40 p-4 text-sm text-destructive"
            >
              {resolution.reason === 'ssh-unsupported'
                ? t(
                    'projectContext.error.ssh',
                    'Project context is unavailable for SSH filesystem targets. Open this project on its owning runtime host.'
                  )
                : t(
                    'projectContext.error.owner',
                    'The project host is unknown. Reconnect or reopen the project from its owning host.'
                  )}
            </div>
          ))}
      </SheetContent>
    </Sheet>
  )
}

function ProjectContextContent({ context }: { context: ProjectContextTarget }) {
  const t = useTranslate()
  const switchId = useId()
  const { snapshot, operation, error, refresh, setEnabled, review } = useProjectContext(context)
  const busy = operation !== null

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 space-y-3 border-b border-border px-4 py-3">
        <div className="flex min-h-11 items-center justify-between gap-3">
          {snapshot ? (
            <label
              htmlFor={switchId}
              className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 text-sm font-medium"
            >
              <span>{t('projectContext.sharing', 'Share project context')}</span>
              <Switch
                id={switchId}
                checked={snapshot.enabled}
                disabled={busy}
                pending={operation === 'enabled' ? 'saving' : undefined}
                onCheckedChange={setEnabled}
              />
            </label>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t('projectContext.readingSettings', 'Reading sharing settings…')}
            </p>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            disabled={busy}
            onClick={() => void refresh()}
            aria-label={t('projectContext.refresh', 'Refresh project context')}
          >
            {operation === 'load' ? (
              <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
            ) : (
              <RefreshCw className="size-4" />
            )}
          </Button>
        </div>
        {snapshot && (
          <p className="text-sm text-muted-foreground">
            {snapshot.enabled
              ? t(
                  'projectContext.sharingOn',
                  'Sharing is enabled for this project on this host. Entries reach agents through their next messages.'
                )
              : t(
                  'projectContext.sharingOff',
                  'Sharing is off. Previously received context remains in agent history.'
                )}
          </p>
        )}
        {error && (
          <div role="alert" className="space-y-2 rounded-lg border border-destructive/40 p-3">
            <p className="text-sm font-medium text-destructive">
              {t('projectContext.error.request', 'Could not load or save project context.')}
            </p>
            <p className="break-words text-sm text-muted-foreground">{error}</p>
            <Button
              type="button"
              variant="outline"
              className="min-h-10"
              disabled={busy}
              onClick={() => void refresh()}
            >
              {t('projectContext.retry', 'Refresh context')}
            </Button>
          </div>
        )}
      </div>
      {snapshot ? (
        <ProjectContextEntries
          snapshot={snapshot}
          context={context}
          busy={busy}
          onReview={review}
        />
      ) : !error ? (
        <p role="status" className="p-4 text-sm text-muted-foreground">
          {t('projectContext.loading', 'Loading project context…')}
        </p>
      ) : null}
    </div>
  )
}
