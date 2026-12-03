import { defineFixture } from '../../../component-fixtures/component-fixture'
import { nativeChatAppearanceStyle } from '../appearance/native-chat-appearance-style'
import { NativeChatDock } from '../pane/dock/NativeChatDock'
import { NativeChatQueuedMessageList } from './NativeChatQueuedMessageList'
import type { QueuedMessageCard } from '../../../../../shared/agent-session/view/structured-agent-session-queued-cards'
import type { StructuredAgentSessionQueuedMessagesController } from './use-structured-agent-session-queued-messages'

const cards: QueuedMessageCard[] = [
  { messageId: 'm1', position: 1, text: 'First queued message', state: 'waiting', hold: 'turn' },
  { messageId: 'm2', position: 2, text: 'Second queued message', state: 'waiting', hold: 'turn' },
  { messageId: 'm3', position: 3, text: 'Third queued message', state: 'waiting', hold: 'turn' }
]

const queue: StructuredAgentSessionQueuedMessagesController = {
  cards,
  queueCapable: true,
  holds: () => false,
  agentMail: [],
  agentMailEditable: () => false,
  mailLeads: false,
  stopping: false,
  clearCapable: true,
  pause: null,
  resume: async () => true,
  clear: async () => true,
  queuePending: null,
  pending: () => null,
  steer: async () => {},
  remove: async () => {},
  editCapable: true,
  editor: undefined,
  edit: async () => {},
  steerHead: undefined,
  isWorking: true,
  reorder: { scope: 'fixture', pending: false, move: async () => {} }
}

function Pane(): React.JSX.Element {
  return (
    <div
      data-native-chat-root="true"
      className="native-chat-appearance flex flex-col bg-chat-pane"
      style={{ ...nativeChatAppearanceStyle({}), height: 700 }}
    >
      <div className="flex min-h-[calc(var(--spacing)*20)] flex-1 flex-col justify-end overflow-hidden p-4 text-sm text-muted-foreground">
        Reorder the messages before they are sent.
      </div>
      <NativeChatDock>
        <NativeChatQueuedMessageList controller={queue} chatWorktreeId={null} />
      </NativeChatDock>
    </div>
  )
}

async function openMenu(frame: HTMLElement, rowIndex: number): Promise<void> {
  const showAll = frame.querySelector<HTMLButtonElement>(
    'button[aria-controls][aria-expanded="false"]'
  )
  showAll?.click()
  await new Promise(requestAnimationFrame)
  const rows = frame.querySelectorAll<HTMLLIElement>('[data-queued-message-id]')
  const row = rows[rowIndex]
  const trigger = row?.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')
  if (!trigger) {
    throw new Error(`Queue row ${rowIndex + 1} has no reorder menu`)
  }
  trigger.focus()
  trigger.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      cancelable: true,
      button: 0,
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true
    })
  )
  await new Promise((resolve) => requestAnimationFrame(resolve))
}

export const middle = defineFixture({
  width: 560,
  render: () => <Pane />,
  interact: (frame) => openMenu(frame, 1)
})

export const first = defineFixture({
  width: 560,
  render: () => <Pane />,
  interact: (frame) => openMenu(frame, 0)
})
