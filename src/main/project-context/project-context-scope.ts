import { getRepoExecutionHostId } from '../../shared/execution-host/execution-host'
import type { Repo } from '../../shared/repository/repo-types'
import type { ProjectHostSetup } from '../../shared/project/project-types'
import { projectHostSetupProjectionFromRepos } from '../../shared/project/host-setup/project-host-setup-projection'
import {
  ProjectContextScopeSchema,
  type ProjectContextScope
} from '../../shared/project-context/project-context-contract'

export function projectContextScope(
  repos: readonly Repo[],
  setups: readonly ProjectHostSetup[],
  repoId: string,
  hostId: string,
  wslDistro: string | null
): ProjectContextScope {
  const matches = repos.filter(
    (repo) => repo.id === repoId && getRepoExecutionHostId(repo) === hostId
  )
  if (matches.length !== 1) {
    throw new Error('Project context requires an unambiguous project on this host.')
  }
  const repo = matches[0]!
  const registered = setups.filter((setup) => setup.repoId === repo.id && setup.hostId === hostId)
  const projects = new Set(registered.map((setup) => setup.projectId))
  if (projects.size > 1) {
    throw new Error('Project context project identity is ambiguous.')
  }
  const projectId =
    registered[0]?.projectId ?? projectHostSetupProjectionFromRepos([repo]).setups[0]?.projectId
  return ProjectContextScopeSchema.parse({
    projectId,
    repoId,
    name: repo.displayName,
    hostId,
    wslDistro
  })
}
