import { FolderTree } from 'lucide-react'
import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../../shared/tavro-profiles/constants'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { GroupHeaderRow } from '../../../../../../shared/sidebar-list/row-types'
import { ProjectHeaderIdentity } from './project-header-identity'

function makeRepo(id: string, displayName: string, badgeColor: string): Repo {
  return {
    id,
    path: `/Users/dragonfly/codeproject/${displayName}`,
    displayName,
    badgeColor,
    addedAt: 1
  } as Repo
}

function makeRow(id: string, label: string, repo?: Repo): GroupHeaderRow {
  return {
    type: 'group-header',
    id,
    groupKey: id,
    label,
    repo,
    icon: { kind: 'project' }
  } as unknown as GroupHeaderRow
}

const DEFAULT_VISUAL = { icon: FolderTree, tone: 'text-foreground' }

const REPO_PIPINEW = makeRepo('repo-pipinew', 'pipinew', '#f97316')
const REPO_DRAGONFLY = makeRepo('repo-dragonfly', 'dragonfly', '#ec4899')
const REPO_DRAVION = makeRepo('repo-dravion', 'Dravion', '#eab308')
const REPO_KERNEX = makeRepo('repo-kernex', 'Kernex', '#22c55e')

export const emblems = defineFixture({
  width: 340,
  store: {
    settings: { ...getDefaultSettings('/fixture'), uiLanguage: 'zh' },
    repos: [REPO_PIPINEW, REPO_DRAGONFLY, REPO_DRAVION, REPO_KERNEX]
  },
  render: () => (
    <div className="space-y-1.5 bg-worktree-sidebar p-4 text-worktree-sidebar-foreground">
      <div className="flex h-8 items-center rounded-md px-2">
        <ProjectHeaderIdentity
          row={makeRow('group-pipinew1', 'pipinew1')}
          label="pipinew1"
          expanded
          headerVisual={DEFAULT_VISUAL}
          folderBackedProjectGroup
          folderPathStatus={null}
          isRepoHeader={false}
        />
      </div>
      <div className="flex h-8 items-center rounded-md pl-5 pr-2">
        <ProjectHeaderIdentity
          row={makeRow('repo-pipinew', 'pipinew', REPO_PIPINEW)}
          label="pipinew"
          expanded={false}
          headerVisual={DEFAULT_VISUAL}
          nestedRepositoryParentFolderName="pipinew1"
          folderPathStatus={null}
          isRepoHeader
        />
      </div>
      <div className="flex h-8 items-center rounded-md px-2">
        <ProjectHeaderIdentity
          row={makeRow('repo-dragonfly', 'dragonfly', REPO_DRAGONFLY)}
          label="dragonfly"
          expanded={false}
          headerVisual={DEFAULT_VISUAL}
          folderPathStatus={null}
          isRepoHeader
        />
      </div>
      <div className="flex h-8 items-center rounded-md px-2">
        <ProjectHeaderIdentity
          row={makeRow('repo-dravion', 'Dravion', REPO_DRAVION)}
          label="Dravion"
          expanded
          headerVisual={DEFAULT_VISUAL}
          folderPathStatus={null}
          isRepoHeader
        />
      </div>
      <div className="flex h-8 items-center rounded-md px-2">
        <ProjectHeaderIdentity
          row={makeRow('repo-kernex', 'Kernex', REPO_KERNEX)}
          label="Kernex"
          expanded
          headerVisual={DEFAULT_VISUAL}
          folderPathStatus={null}
          isRepoHeader
        />
      </div>
    </div>
  )
})
