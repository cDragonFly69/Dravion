import { getDefaultSettings } from '../../../../../../shared/tavro-profiles/constants'
import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { makeRepo, makeWorktree } from '../../../worktree-jump/worktree-jump-palette-test-fixtures'
import WorktreeCard from '../surface/WorktreeCard'

const repo = { ...makeRepo(), displayName: 'tavro' }
const worktree = makeWorktree('identity-fixture', 'Primary workspace', {
  branch: 'main',
  isMainWorktree: true,
  isSparse: true,
  sparseDirectories: ['src/renderer']
})

const folderRepo = {
  ...repo,
  id: 'folder-repo',
  kind: 'folder' as const,
  path: '/Users/fixture/projects/Dravion',
  displayName: '~'
}
const currentFolderWorkspace = makeWorktree('current-project-folder', '~', {
  repoId: folderRepo.id,
  branch: '',
  head: '',
  path: folderRepo.path,
  isMainWorktree: true
})
const otherFolderWorkspace = makeWorktree('other-project-folder', 'design-system', {
  branch: 'feature/colors',
  path: '/Users/fixture/projects/design-system'
})

function currentProjectFolderFixture(experimentalNewWorktreeCardStyle: boolean) {
  return defineFixture({
    width: 280,
    store: {
      settings: { ...getDefaultSettings('/home/fixture'), experimentalNewWorktreeCardStyle },
      repos: [folderRepo, repo],
      worktreesByRepo: {
        [folderRepo.id]: [currentFolderWorkspace],
        [repo.id]: [otherFolderWorkspace]
      },
      worktreeCardProperties: ['status', 'branch']
    },
    render: () => (
      <div className="flex flex-col gap-1 bg-worktree-sidebar p-2 text-worktree-sidebar-foreground">
        <WorktreeCard
          worktree={currentFolderWorkspace}
          repo={folderRepo}
          isActive
          hideRepoBadge
          nativeDragEnabled={false}
        />
        <WorktreeCard
          worktree={otherFolderWorkspace}
          repo={repo}
          isActive={false}
          hideRepoBadge
          nativeDragEnabled={false}
        />
      </div>
    ),
    interact: (frame) => {
      const [active, inactive] = frame.querySelectorAll('[data-worktree-card-surface]')
      const marker = active?.querySelector('[data-current-project-folder]')
      if (
        marker?.textContent?.trim() !== 'Dravion' ||
        marker.getAttribute('title') !== folderRepo.path ||
        !marker.querySelector('svg')
      ) {
        throw new Error('The active sidebar workspace must identify its current project folder')
      }
      if (!inactive || inactive.querySelector('[data-current-project-folder]')) {
        throw new Error('Inactive workspaces must not display the current project marker')
      }
    }
  })
}

export const currentProjectFolder = currentProjectFolderFixture(true)
export const currentProjectFolderClassic = currentProjectFolderFixture(false)

export const primarySparse = defineFixture({
  width: 320,
  store: {
    settings: {
      ...getDefaultSettings('/home/fixture'),
      experimentalNewWorktreeCardStyle: true
    },
    repos: [repo],
    worktreesByRepo: { [repo.id]: [worktree] },
    worktreeCardProperties: ['status', 'branch']
  },
  render: () => (
    <div className="bg-worktree-sidebar p-2 text-worktree-sidebar-foreground">
      <WorktreeCard
        worktree={worktree}
        repo={repo}
        isActive
        inPinnedSection
        nativeDragEnabled={false}
      />
    </div>
  )
})

const imageRepo = {
  ...makeRepo(),
  id: 'repo-image',
  displayName: 'tavro-app',
  repoIcon: {
    type: 'image' as const,
    source: 'upload' as const,
    src: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="12" fill="%2309090b"/><circle cx="12" cy="12" r="9" fill="none" stroke="%23ffffff" stroke-width="1.5"/><circle cx="12" cy="12" r="5" fill="%23ffffff"/><circle cx="9.5" cy="9.5" r="2" fill="%2309090b"/></svg>'
  }
}

const pinnedWorktree = makeWorktree('pinned-classic', 'tavro worktree space', {
  repoId: imageRepo.id,
  branch: 'nwparker/tracked-source-clone-benchmark',
  isPinned: true
})

const statusGroupWorktree = makeWorktree('status-classic', 'Bot Header UX', {
  repoId: imageRepo.id,
  branch: 'nwparker/Bot-Header-UX'
})

const statusGroupLettersWorktree = makeWorktree('status-letters', 'API rate limiting', {
  repoId: repo.id,
  branch: 'nwparker/api-rate-limiting'
})

const sshRepo = {
  ...makeRepo(),
  id: 'repo-ssh',
  displayName: 'language-tools',
  connectionId: 'ssh-devbox',
  badgeColor: '#14b8a6'
}

const sshWorktree = makeWorktree('status-ssh', 'language issues/PRs', {
  repoId: sshRepo.id,
  branch: 'nwparker/language-issues'
})

export const classicRepoBadgePlacement = defineFixture({
  width: 340,
  store: {
    settings: {
      ...getDefaultSettings('/home/fixture'),
      experimentalNewWorktreeCardStyle: false
    },
    repos: [imageRepo, repo, sshRepo],
    worktreesByRepo: {
      [imageRepo.id]: [pinnedWorktree, statusGroupWorktree],
      [repo.id]: [statusGroupLettersWorktree],
      [sshRepo.id]: [sshWorktree]
    },
    worktreeCardProperties: ['status', 'branch']
  },
  render: () => (
    <div className="flex flex-col gap-2 bg-worktree-sidebar p-2 text-worktree-sidebar-foreground">
      <div className="px-2 text-xs font-semibold text-muted-foreground">Pinned</div>
      <WorktreeCard
        worktree={pinnedWorktree}
        repo={imageRepo}
        isActive={false}
        inPinnedSection
        nativeDragEnabled={false}
      />
      <div className="px-2 pt-1 text-xs font-semibold text-muted-foreground">In progress</div>
      <WorktreeCard
        worktree={statusGroupWorktree}
        repo={imageRepo}
        isActive={false}
        nativeDragEnabled={false}
      />
      <WorktreeCard
        worktree={statusGroupLettersWorktree}
        repo={repo}
        isActive={false}
        nativeDragEnabled={false}
      />
      <WorktreeCard
        worktree={sshWorktree}
        repo={sshRepo}
        isActive={false}
        nativeDragEnabled={false}
      />
    </div>
  )
})
