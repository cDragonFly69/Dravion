import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { NotebookText } from 'lucide-react'
import {
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { HostListOverflowNote } from '@/components/host-picker/HostListOverflowNote'
import { HostListSearchField } from '@/components/host-picker/HostListSearchField'
import { useBoundedHostRows } from '@/components/host-picker/use-bounded-host-rows'
import type { Repo } from '../../../../shared/repository/repo-types'
import { ProjectContextSheet } from './ProjectContextSheet'
import { projectContextHostLabel } from './project-context-labels'
import { projectContextRepoKey } from './project-context-target'

const OpenProjectContext = createContext<((repo: Repo) => void) | null>(null)

export function ProjectContextPanelProvider({ children }: { children: ReactNode }) {
  const [repo, setRepo] = useState<Repo | null>(null)
  const [open, setOpen] = useState(false)

  const openProjectContext = useCallback((next: Repo) => {
    setRepo(next)
    setOpen(true)
  }, [])

  return (
    <OpenProjectContext.Provider value={openProjectContext}>
      {children}
      {repo ? <ProjectContextSheet repo={repo} open={open} onOpenChange={setOpen} /> : null}
    </OpenProjectContext.Provider>
  )
}

export function ProjectContextMenuItem({
  repo,
  hostRepos
}: {
  repo: Repo
  hostRepos?: ReadonlyMap<string, Repo>
}) {
  const t = useTranslate()
  const openProjectContext = useContext(OpenProjectContext)
  const hosts = hostRepos ? [...hostRepos.values()] : [repo]
  const rows = useBoundedHostRows(
    hosts.map((hostRepo) => ({
      id: projectContextRepoKey(hostRepo),
      label: projectContextHostLabel(hostRepo, t),
      repo: hostRepo
    }))
  )
  if (!openProjectContext) {
    throw new Error('ProjectContextMenuItem requires ProjectContextPanelProvider.')
  }
  const label = t('projectContext.open', 'Project context')

  if (hosts.length <= 1) {
    return (
      <DropdownMenuItem density="comfortable" onSelect={() => openProjectContext(hosts[0] ?? repo)}>
        <NotebookText className="size-4" />
        {label}
      </DropdownMenuItem>
    )
  }

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger density="comfortable">
        <NotebookText className="size-4" />
        {label}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        {rows.searchable ? (
          <HostListSearchField value={rows.query} onChange={rows.setQuery} inMenu />
        ) : null}
        <div className="max-h-80 overflow-y-auto scrollbar-sleek">
          {rows.shown.map((row) => (
            <DropdownMenuItem
              key={row.id}
              density="comfortable"
              onSelect={() => openProjectContext(row.repo)}
            >
              {row.label}
            </DropdownMenuItem>
          ))}
        </div>
        <HostListOverflowNote hiddenCount={rows.hiddenCount} />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}
