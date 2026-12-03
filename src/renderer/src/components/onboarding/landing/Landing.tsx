import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import { AlertTriangle, ExternalLink, FolderPlus, GitBranchPlus, Info, X } from 'lucide-react'
import { useAppStore } from '../../../store/index'
import { isGitRepoKind } from '../../../../../shared/repository/repo-kind'
import type { Repo } from '../../../../../shared/repository/repo-types'
import {
  dismissPreflightIssue,
  githubProjectKeys,
  isPreflightIssueDismissed
} from './landing-preflight-dismissal'
import { useShortcutKeyDetails } from '@/lib/keyboard/useShortcutLabel'
import { useTranslate } from '@/i18n/use-translate'
import type { PreflightIssue } from './landing-preflight-issues'
import { useLandingPreflightRuntime } from './landing-preflight-runtime'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { LandingBrand, LandingShortcutList, type LandingShortcutItem } from './landing-layout'

function dismissedPreflightIssueIds(issues: PreflightIssue[], repos: readonly Repo[]): Set<string> {
  return new Set(
    issues
      .filter((issue) => issue.dismissible && isPreflightIssueDismissed(issue.id, repos))
      .map((issue) => issue.id)
  )
}

function PreflightBanner({
  issues,
  repos
}: {
  issues: PreflightIssue[]
  repos: readonly Repo[]
}): React.JSX.Element | null {
  const t = useTranslate()
  // Recheck dismissals when the GitHub project set changes so expired nudges can reappear.
  const githubKey = githubProjectKeys(repos).join('|')
  const [dismissed, setDismissed] = useState<Set<string>>(() =>
    dismissedPreflightIssueIds(issues, repos)
  )

  // Reseed only when GitHub projects change; issues identity is stable and would reset transient dismissals each render.
  const reseedDismissed = useEffectEvent(() =>
    setDismissed(dismissedPreflightIssueIds(issues, repos))
  )
  useEffect(() => {
    reseedDismissed()
  }, [githubKey])

  const visibleIssues = issues.filter((issue) => !dismissed.has(issue.id))
  if (visibleIssues.length === 0) {
    return null
  }

  const dismiss = (issue: PreflightIssue): void => {
    dismissPreflightIssue(issue.id, repos)
    setDismissed((prev) => new Set(prev).add(issue.id))
  }

  return (
    <div className="mt-8 space-y-4 border-t border-border pt-5">
      {visibleIssues.map((issue) => (
        <div key={issue.id} className="flex items-start gap-3">
          {issue.dismissible ? (
            <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          ) : (
            <AlertTriangle
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-status-warning-text"
            />
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-medium text-foreground">{issue.title}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">{issue.description}</p>
            <Button
              type="button"
              variant="link"
              size="inlineText"
              onClick={(event) => openAppHttpLink(issue.fixUrl, { event })}
            >
              {issue.fixLabel}
              <ExternalLink aria-hidden />
            </Button>
          </div>
          {issue.dismissible && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost-muted"
                  size="icon-xs"
                  onClick={() => dismiss(issue)}
                  aria-label={t('auto.components.Landing.preflightDismiss', 'Dismiss')}
                >
                  <X aria-hidden />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {t('auto.components.Landing.preflightDismiss', 'Dismiss')}
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      ))}
    </div>
  )
}

export default function Landing(): React.JSX.Element {
  const t = useTranslate()
  const repos = useAppStore((s) => s.repos)
  const openModal = useAppStore((s) => s.openModal)

  const createActionLabel =
    repos.length > 0 && repos.every((repo) => isGitRepoKind(repo))
      ? t('auto.components.NewWorkspaceComposerModal.createWorktree', 'Create worktree')
      : t('auto.components.NewWorkspaceComposerModal.createWorkspace', 'Create workspace')
  const moveUpLabel = t('auto.components.Landing.moveUpWorkspace', 'Move up workspace')
  const moveDownLabel = t('auto.components.Landing.moveDownWorkspace', 'Move down workspace')
  const hasProjects = repos.length > 0

  // Probe the active execution host, including remote runtimes.
  const { preflightIssues } = useLandingPreflightRuntime()

  const createWorktreeShortcut = useShortcutKeyDetails('workspace.create')
  const previousWorktreeShortcut = useShortcutKeyDetails('worktree.navigateUp')
  const nextWorktreeShortcut = useShortcutKeyDetails('worktree.navigateDown')
  const shortcuts = useMemo<LandingShortcutItem[]>(() => {
    return [
      { id: 'create', shortcut: createWorktreeShortcut, action: createActionLabel },
      { id: 'up', shortcut: previousWorktreeShortcut, action: moveUpLabel },
      { id: 'down', shortcut: nextWorktreeShortcut, action: moveDownLabel }
    ]
  }, [
    createActionLabel,
    moveUpLabel,
    moveDownLabel,
    createWorktreeShortcut,
    nextWorktreeShortcut,
    previousWorktreeShortcut
  ])

  return (
    <div className="absolute inset-0 @container overflow-y-auto bg-background scrollbar-sleek">
      <div className="flex min-h-full items-center justify-center px-6 py-12 @3xl:px-12">
        <div className="w-full max-w-3xl">
          <LandingBrand hasProjects={hasProjects} />

          <div className="mt-10 grid gap-8 @2xl:grid-cols-2 @2xl:gap-12">
            <section aria-labelledby="landing-start-heading" className="min-w-0">
              <h2 id="landing-start-heading" className="mb-4 text-sm font-medium text-foreground">
                {t('auto.components.Landing.start', 'Start working')}
              </h2>
              <div className="space-y-5">
                <div className="space-y-2">
                  <Button
                    type="button"
                    size="lg"
                    className="w-full justify-start"
                    onClick={() => openModal('add-repo')}
                  >
                    <FolderPlus aria-hidden />
                    {t('auto.components.Landing.f9eaa9e12d', 'Add project')}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    {t(
                      'auto.components.Landing.projectHint',
                      'Open an existing folder or Git repository.'
                    )}
                  </p>
                </div>
                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    className="w-full justify-start"
                    onClick={() =>
                      openModal('new-workspace-composer', { telemetrySource: 'unknown' })
                    }
                  >
                    <GitBranchPlus aria-hidden />
                    {createActionLabel}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    {t(
                      'auto.components.Landing.workspaceHint',
                      'Prepare a workspace for a new task.'
                    )}
                  </p>
                </div>
              </div>
            </section>

            <LandingShortcutList shortcuts={shortcuts} />
          </div>

          {preflightIssues.length > 0 && <PreflightBanner issues={preflightIssues} repos={repos} />}
        </div>
      </div>
    </div>
  )
}
