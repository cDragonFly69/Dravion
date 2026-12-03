import { defineFixture } from '@/component-fixtures/component-fixture'
import type { AgentCliUpdateHost } from '@/store/slices/runtime-host-updates/agent-cli-updates'
import { AgentCliUpdateCard } from '../../components/agent-cli-update/AgentCliUpdateCard'
import { UpdateCard } from '../../components/maintenance/update-card/UpdateCard'
import { NotificationCardStack } from '../../components/notifications/NotificationCardStack'

const AGENT_UPDATES: ReadonlyMap<string, AgentCliUpdateHost> = new Map([
  [
    '',
    {
      updates: [
        {
          agent: 'claude',
          installedVersion: '2.1.332',
          latestVersion: '2.1.333',
          command: 'claude update',
          runnable: true
        }
      ],
      runs: {}
    }
  ]
])

export const simultaneousUpdates = defineFixture({
  width: 1280,
  store: {
    agentCliUpdates: AGENT_UPDATES,
    updateStatus: {
      state: 'available',
      version: '2.0.8',
      releaseUrl: 'https://example.com/releases/v2.0.8',
      changelog: null
    },
    updateChangelog: null,
    updateCardCollapsed: false,
    dismissedUpdateVersion: null,
    updateReassuranceSeen: true
  },
  setup: () => {
    window.localStorage.setItem(
      'tavro.agentCliUpdateCard.v1',
      JSON.stringify({ closedAt: 0, seen: [] })
    )
  },
  interact: async (frame) => {
    await Promise.all(
      frame.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => {}))
    )
  },
  render: () => (
    <div className="h-[868px]">
      <NotificationCardStack>
        <UpdateCard />
        <AgentCliUpdateCard />
      </NotificationCardStack>
    </div>
  )
})
