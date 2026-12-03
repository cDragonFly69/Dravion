import { useId, useMemo, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import type { ProjectContextEntry } from '../../../../shared/project-context/project-context-contract'
import {
  projectContextKindLabel,
  projectContextStatusLabel,
  projectContextEvidenceLabel
} from './project-context-labels'
import type { ProjectContextReviewAction } from './project-context-client'
import type { ProjectContextTarget } from './project-context-target'
import { ProjectContextSource } from './ProjectContextSource'

export function ProjectContextEntryCard({
  entry,
  context,
  busy,
  onReview
}: {
  entry: ProjectContextEntry
  context: ProjectContextTarget
  busy: boolean
  onReview: (entry: ProjectContextEntry, action: ProjectContextReviewAction) => void
}) {
  const t = useTranslate()
  const locale = useIntlLocale()
  const sourceId = useId()
  const [sourceOpen, setSourceOpen] = useState(false)
  const dateFormat = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeStyle: 'short'
      }),
    [locale]
  )
  const currentReceipts = entry.receipts.filter((receipt) => receipt.revision === entry.revision)
  const historicalReceipts = entry.receipts.filter((receipt) => receipt.revision < entry.revision)
  const source = entry.source

  return (
    <article className="min-w-0 space-y-3 rounded-lg border border-border bg-background p-4">
      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary">{projectContextKindLabel(entry.kind, t)}</Badge>
        <Badge variant={entry.status === 'pending' ? 'warning' : 'outline'}>
          {projectContextStatusLabel(entry.status, t)}
        </Badge>
        {entry.excluded && (
          <Badge variant="outline">{t('projectContext.excluded', 'Excluded from sharing')}</Badge>
        )}
      </div>
      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{entry.summary}</p>
      {entry.evidence && (
        <p className="break-words text-sm text-muted-foreground">
          {projectContextEvidenceLabel(entry.evidence, t)}
        </p>
      )}
      <dl className="space-y-2 text-xs">
        <div className="grid min-w-0 grid-cols-[5rem_minmax(0,1fr)] gap-2">
          <dt className="text-muted-foreground">
            {t('projectContext.source.session', 'Conversation')}
          </dt>
          <dd className="min-w-0 break-words">
            <p>
              {source.sessionName || t('projectContext.source.untitled', 'Untitled conversation')}
            </p>
            <p className="break-all font-mono text-muted-foreground">{source.sessionId}</p>
          </dd>
        </div>
        <div className="grid min-w-0 grid-cols-[5rem_minmax(0,1fr)] gap-2">
          <dt className="text-muted-foreground">{t('projectContext.source.agent', 'Agent')}</dt>
          <dd className="break-words">{source.agent}</dd>
        </div>
        <div className="grid min-w-0 grid-cols-[5rem_minmax(0,1fr)] gap-2">
          <dt className="text-muted-foreground">
            {t('projectContext.source.observed', 'Recorded')}
          </dt>
          <dd>{dateFormat.format(source.observedAt)}</dd>
        </div>
        <div className="grid min-w-0 grid-cols-[5rem_minmax(0,1fr)] gap-2">
          <dt className="text-muted-foreground">{t('projectContext.source.branch', 'Branch')}</dt>
          <dd className="break-all font-mono">
            {source.branch || t('projectContext.source.noBranch', 'Not recorded')}
          </dd>
        </div>
        <div className="grid min-w-0 grid-cols-[5rem_minmax(0,1fr)] gap-2">
          <dt className="text-muted-foreground">{t('projectContext.source.head', 'HEAD')}</dt>
          <dd className="break-all font-mono">
            {source.head || t('projectContext.source.noHead', 'Not recorded')}
          </dd>
        </div>
        <div className="grid min-w-0 grid-cols-[5rem_minmax(0,1fr)] gap-2">
          <dt className="text-muted-foreground">
            {t('projectContext.source.directory', 'Directory')}
          </dt>
          <dd className="break-all font-mono">{source.worktreePath}</dd>
        </div>
        {source.paths?.length ? (
          <div className="grid min-w-0 grid-cols-[5rem_minmax(0,1fr)] gap-2">
            <dt className="text-muted-foreground">{t('projectContext.source.files', 'Files')}</dt>
            <dd className="whitespace-pre-wrap break-all font-mono">{source.paths.join('\n')}</dd>
          </div>
        ) : null}
      </dl>
      <div className="space-y-2 border-t border-border pt-3">
        <p className="text-xs font-medium">
          {t('projectContext.receipts.title', 'Receipts for revision {{revision}}', {
            revision: entry.revision
          })}
        </p>
        {currentReceipts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('projectContext.receipts.none', 'No delivery receipt for this revision yet.')}
          </p>
        ) : (
          <ul className="space-y-2 text-xs">
            {currentReceipts.map((receipt) => (
              <li key={`${receipt.sessionId}:${receipt.revision}`} className="break-words">
                <p>
                  {receipt.agent} · {receipt.sessionName || receipt.sessionId}
                </p>
                <p className="text-muted-foreground">{dateFormat.format(receipt.receivedAt)}</p>
              </li>
            ))}
          </ul>
        )}
        {historicalReceipts.length > 0 && (
          <details className="text-xs text-muted-foreground">
            <summary className="flex min-h-10 cursor-pointer items-center text-sm underline-offset-4 hover:underline">
              {t('projectContext.receipts.history', 'Earlier revision receipts ({{count}})', {
                count: historicalReceipts.length
              })}
            </summary>
            <p className="pb-2">
              {t(
                'projectContext.receipts.historyNotice',
                'Earlier receipts do not confirm delivery of the current revision.'
              )}
            </p>
            <ul className="space-y-2">
              {historicalReceipts.map((receipt) => (
                <li key={`${receipt.sessionId}:${receipt.revision}`} className="break-words">
                  <p>
                    {receipt.agent} · {receipt.sessionName || receipt.sessionId}
                  </p>
                  <p>
                    {t('projectContext.receipts.revision', 'Revision {{revision}} · {{time}}', {
                      revision: receipt.revision,
                      time: dateFormat.format(receipt.receivedAt)
                    })}
                  </p>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-border pt-2">
        <Button
          type="button"
          variant="ghost"
          className="min-h-10"
          aria-expanded={sourceOpen}
          aria-controls={sourceId}
          onClick={() => setSourceOpen((value) => !value)}
        >
          {sourceOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
          {t('projectContext.source.show', 'Original source')}
        </Button>
        {entry.status === 'pending' && (
          <Button
            type="button"
            variant="outline"
            className="min-h-10"
            disabled={busy}
            onClick={() => onReview(entry, 'confirm')}
          >
            {t('projectContext.confirm', 'Confirm statement')}
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          className="min-h-10"
          disabled={busy}
          onClick={() => onReview(entry, entry.excluded ? 'include' : 'exclude')}
        >
          {entry.excluded
            ? t('projectContext.include', 'Include')
            : t('projectContext.exclude', 'Exclude')}
        </Button>
      </div>
      {sourceOpen && (
        <div id={sourceId}>
          <ProjectContextSource
            key={`${entry.id}:${entry.revision}`}
            context={context}
            entry={entry}
          />
        </div>
      )}
    </article>
  )
}
