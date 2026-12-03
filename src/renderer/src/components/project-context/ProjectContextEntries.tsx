import { useId, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useTranslate } from '@/i18n/use-translate'
import {
  ProjectContextKindSchema,
  projectContextScopeKey,
  type ProjectContextEntry,
  type ProjectContextSnapshot
} from '../../../../shared/project-context/project-context-contract'
import { ProjectContextEntryCard } from './ProjectContextEntryCard'
import { projectContextKindLabel } from './project-context-labels'
import type { ProjectContextReviewAction } from './project-context-client'
import type { ProjectContextTarget } from './project-context-target'

const ENTRIES_PER_PAGE = 20

export function ProjectContextEntries({
  snapshot,
  context,
  busy,
  onReview
}: {
  snapshot: ProjectContextSnapshot
  context: ProjectContextTarget
  busy: boolean
  onReview: (entry: ProjectContextEntry, action: ProjectContextReviewAction) => void
}) {
  const t = useTranslate()
  const filterId = useId()
  const [kind, setKind] = useState('all')
  const [limit, setLimit] = useState(ENTRIES_PER_PAGE)
  const entries = useMemo(
    () =>
      snapshot.entries
        .filter((entry) => kind === 'all' || entry.kind === kind)
        .toSorted((a, b) => b.updatedAt - a.updatedAt),
    [snapshot.entries, kind]
  )
  const visible = entries.slice(0, limit)

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-sleek">
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor={filterId} className="text-sm text-muted-foreground">
              {t('projectContext.category', 'Category')}
            </label>
            <Select
              value={kind}
              onValueChange={(value) => {
                setKind(value)
                setLimit(ENTRIES_PER_PAGE)
              }}
            >
              <SelectTrigger id={filterId} className="min-h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="min-h-10">
                  {t('projectContext.kind.all', 'All categories')}
                </SelectItem>
                {ProjectContextKindSchema.options.map((value) => (
                  <SelectItem key={value} value={value} className="min-h-10">
                    {projectContextKindLabel(value, t)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <p role="status" className="text-xs text-muted-foreground">
            {t('projectContext.count', 'Entries: {{count}}', { count: entries.length })}
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          {t(
            'projectContext.receipts.explanation',
            'A receipt only confirms that the provider accepted the message carrying this revision; it does not prove the model understood or acted on it. Viewing this panel or its sources does not create a receipt.'
          )}
        </p>
        {entries.length === 0 ? (
          <div className="space-y-2 rounded-lg border border-dashed border-border px-4 py-8">
            <p className="text-sm font-medium">
              {t('projectContext.empty.title', 'No context entries yet')}
            </p>
            <p className="text-sm text-muted-foreground">
              {snapshot.entries.length === 0
                ? t(
                    'projectContext.empty.description',
                    'Key statements and evidence from project conversations will appear here with their sources.'
                  )
                : t('projectContext.empty.category', 'This category has no recorded entries.')}
            </p>
          </div>
        ) : (
          <div className="space-y-3" aria-busy={busy}>
            {visible.map((entry) => (
              <ProjectContextEntryCard
                key={`${projectContextScopeKey(snapshot.scope)}:${entry.id}`}
                entry={entry}
                context={context}
                busy={busy}
                onReview={onReview}
              />
            ))}
          </div>
        )}
        {visible.length < entries.length && (
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full"
            onClick={() => setLimit((value) => value + ENTRIES_PER_PAGE)}
          >
            {t('projectContext.showMore', 'Show more ({{shown}} of {{total}})', {
              shown: visible.length,
              total: entries.length
            })}
          </Button>
        )}
      </div>
    </div>
  )
}
