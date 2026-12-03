import { DndContext } from '@dnd-kit/core'
import type { CSSProperties } from 'react'
import { defineFixture } from '../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../shared/tavro-profiles/constants'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { ConfirmationDialogProvider } from '../../components/dismiss/confirmation/confirmation-dialog'
import TabGroupPanel from '../../components/tab-group/TabGroupPanel'
import { APP_RAIL_WIDTH } from '../../components/app-rail/app-rail-layout'
import { AppShellLeftColumn } from './AppShellLeftColumn'
import { TitlebarLeftControls } from './TitlebarLeftControls'
import { useAppChromeLayout } from './use-app-chrome-layout'

const WORKSPACE = 'titlebar-spacing-workspace'
const GROUP = 'titlebar-spacing-group'

function HeaderFixture(): React.JSX.Element {
  const layout = useAppChromeLayout()
  return (
    <ConfirmationDialogProvider>
      <DndContext>
        <div
          className="relative flex h-36 overflow-hidden bg-background"
          style={
            { '--left-titlebar-overhang': `${layout.leftTitlebarOverhang}px` } as CSSProperties
          }
        >
          <AppShellLeftColumn
            layout={layout}
            titlebarLeftControls={<TitlebarLeftControls layout={layout} />}
            rail={<div style={{ width: APP_RAIL_WIDTH }} />}
            list={
              <div
                data-fixture-sidebar=""
                className="border-r border-border bg-worktree-sidebar"
                style={{ width: layout.sidebarOpen ? layout.sidebarWidth : 0 }}
              />
            }
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="h-1 shrink-0 bg-tab-bar" />
            <TabGroupPanel
              groupId={GROUP}
              worktreeId={WORKSPACE}
              isVisible
              isFocused
              hasSplitGroups={false}
              touchesRightEdge
              touchesLeftEdge
              reserveClosedExplorerToggleSpace={false}
              reserveLeftTitlebarSpace
            />
          </div>
        </div>
      </DndContext>
    </ConfirmationDialogProvider>
  )
}

function fixture({
  width = 1000,
  sidebarWidth = 280,
  sidebarOpen = true,
  rail = true,
  count = 1
} = {}) {
  const tabs: Tab[] = Array.from({ length: count }, (_, index) => ({
    id: `chat-${index}`,
    entityId: `session-${index}`,
    worktreeId: WORKSPACE,
    groupId: GROUP,
    contentType: 'agent-session',
    agentSessionAgent: 'codex',
    label: index === 0 ? 'Codex Chat' : `Review a long project conversation ${index}`,
    customLabel: null,
    color: null,
    sortOrder: index,
    createdAt: index
  }))
  return defineFixture({
    width,
    store: {
      settings: { ...getDefaultSettings('/fixture-home'), experimentalAppRail: rail },
      activeView: 'terminal',
      activeWorktreeId: WORKSPACE,
      workspaceSessionReady: true,
      sidebarWidth,
      sidebarOpen,
      rightSidebarOpen: false,
      unifiedTabsByWorktree: { [WORKSPACE]: tabs },
      groupsByWorktree: {
        [WORKSPACE]: [
          {
            id: GROUP,
            worktreeId: WORKSPACE,
            activeTabId: 'chat-0',
            tabOrder: tabs.map((t) => t.id)
          }
        ]
      },
      activeGroupIdByWorktree: { [WORKSPACE]: GROUP }
    },
    render: () => <HeaderFixture />
  })
}

export const sidebar = fixture()
export const narrowSidebar = fixture({ sidebarWidth: 220 })
export const collapsed = fixture({ sidebarOpen: false })
export const legacy = fixture({ sidebarWidth: 220, rail: false })
export const legacyCollapsed = fixture({ sidebarOpen: false, rail: false })
export const narrowWindow = fixture({ width: 720, sidebarWidth: 220, count: 8 })
