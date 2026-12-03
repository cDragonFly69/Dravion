import type { ProjectHostSetup } from '../../../../../../shared/project/project-types'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import {
  getRepoHostIdentity,
  getRepoRegistrationHostIds
} from '../../../../../../shared/repository/repo-host-identity'
import '@/lib/workspace/creation/new-workspace-composer-repo'
import { getNewWorkspaceDialogEligibleRepos } from '../../../../../../shared/new-workspace/new-workspace-dialog-repo'
import { useAppStore } from '@/store'
import {
  getRepoWorkspaceCreationTargetHint,
  type WorkspaceCreationTargetHint
} from '@/lib/workspace/creation/project-host-workspace-target'

/** A single-host project header's create target, when its repo id alone can't pick the host. */
export function getHeaderCreateWorkspaceTarget(
  repo: Repo,
  repos: readonly Repo[],
  projectHostSetups: readonly ProjectHostSetup[]
): { initialWorkspaceTarget?: WorkspaceCreationTargetHint } {
  // A unique id already names one checkout; a host hint would canonicalize to the host's first one.
  if (getRepoRegistrationHostIds(repos, repo.id).size < 2) {
    return {}
  }
  const identity = getRepoHostIdentity(repo)
  // Plumbing repos the composer can't target keep the id path, which maps them to an eligible sibling.
  return getNewWorkspaceDialogEligibleRepos(repos).some(
    (candidate) => getRepoHostIdentity(candidate) === identity
  )
    ? { initialWorkspaceTarget: getRepoWorkspaceCreationTargetHint(repo, projectHostSetups) }
    : {}
}

import { openDraftAgentSession } from '@/lib/workspace/creation/draft-agent-session-flow'

/** A project header's Create: opens the unified New Agent draft session for its repo without eagerly creating Git refs. */
export function openHeaderCreateComposer(repo: Repo, { pinHost }: { pinHost: boolean }): void {
  openDraftAgentSession({
    repo,
    trigger: 'sidebar-project-header',
    pinHost
  })
}

/** Explicit advanced modal entry preserved for sparse checkout, work item links, and VM recipes. */
export function openHeaderAdvancedWorkspaceComposer(
  repo: Repo,
  { pinHost }: { pinHost: boolean }
): void {
  const { repos, projectHostSetups, openModal } = useAppStore.getState()
  openModal('new-workspace-composer', {
    initialRepoId: repo.id,
    ...(pinHost ? getHeaderCreateWorkspaceTarget(repo, repos, projectHostSetups) : {}),
    telemetrySource: 'sidebar'
  })
}
