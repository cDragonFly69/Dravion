import { useState } from 'react'
import { defineFixture } from '@/component-fixtures/component-fixture'
import WorktreeCard from './workspace-card/surface/WorktreeCard'
import { SidebarActivityFilterBar } from './worktree-list/controls/SidebarActivityFilterBar'
import type { SidebarActivityFocusMode } from './worktree-list/listing/sidebar-activity-focus-filter'
import {
  FIXTURE_REPO,
  makeWorktree,
  seedWorkspaces,
  type WorkspaceSeed
} from './worktree-card-slot-fixture-seeds'

const now = 1_796_140_000_000
const seeds: WorkspaceSeed[] = [
  {
    id: 'desktop',
    name: 'desktop/scheduler-visuals',
    agents: [
      {
        agentType: 'codex',
        state: 'working',
        minutesAgo: 2,
        prompt: 'Optimize the model menu',
        toolName: 'Edit'
      },
      { agentType: 'claude', state: 'done', minutesAgo: 5, prompt: 'Review the sidebar layout' }
    ]
  },
  {
    id: 'mola',
    name: 'mola',
    agents: [
      {
        agentType: 'antigravity',
        state: 'done',
        minutesAgo: 3,
        prompt: 'Hello',
        message: 'Verification Required',
        failed: true
      }
    ]
  },
  { id: 'empty', name: 'new-workspace', agents: [] }
]

function ProgressiveSidebarFixture() {
  const [mode, setMode] = useState<SidebarActivityFocusMode>('all')
  const shown =
    mode === 'unread'
      ? seeds.filter((seed) => seed.agents.some((agent) => agent.unread))
      : mode === 'active'
        ? seeds.filter((seed) => seed.agents.length > 0)
        : seeds
  return (
    <div className="bg-worktree-sidebar p-2 text-worktree-sidebar-foreground">
      <SidebarActivityFilterBar
        mode={mode}
        unreadCount={1}
        activeCount={2}
        onModeChange={setMode}
      />
      <div className="px-3 py-1.5 text-sm font-semibold">Tavro</div>
      {shown.map((seed) => (
        <WorktreeCard
          key={seed.id}
          worktree={makeWorktree(seed, now)}
          repo={FIXTURE_REPO}
          isActive={seed.id === 'mola'}
          hideRepoBadge
          flushSurface
          contentIndent={20}
          nativeDragEnabled={false}
        />
      ))}
    </div>
  )
}

export const grouped = defineFixture({
  width: 320,
  setup: () => seedWorkspaces(seeds, now),
  render: () => <ProgressiveSidebarFixture />
})

export const expanded = defineFixture({
  ...grouped,
  interact: async (frame) => {
    frame.querySelector<HTMLButtonElement>('.compact-agent-summary-panel button')?.click()
    await new Promise((resolve) => setTimeout(resolve, 260))
  }
})
