import { useState } from 'react'
import { defineFixture } from '@/component-fixtures/component-fixture'
import { setRendererUiLanguage } from '@/i18n/i18n'
import type { SessionOptionDescriptor } from '../../../../../../../shared/native-chat/input/native-chat-session-options'
import { NativeChatSessionOptionPopover } from './NativeChatSessionOptionPopover'
import type { NativeChatCcSwitchControl } from './use-native-chat-cc-switch'

// Recorded official agy 1.5.21 configOptions, 2026-12-01; offline UI replay, not account access.
const models = [
  ['gemini-4-neon', 'Gemini 4 Neon'],
  ['gemini-4-carbon', 'Gemini 4 Carbon'],
  ['gemini-4-hydrogen', 'Gemini 4 Hydrogen'],
  ['gemini-pro-orchestrator-neon', 'Orchestrator (Neon)'],
  ['gemini-pro-orchestrator', 'Orchestrator (Carbon)'],
  ['gemini-pro-orchestrator-argon', 'Orchestrator (Argon)'],
  ['claude-opus-5-5', 'Claude Opus 5.5'],
  ['claude-sonnet-5-5', 'Claude Sonnet 5.5']
].map(([value, label]) => ({ value, label }))

const native: NativeChatCcSwitchControl = {
  app: undefined,
  available: false,
  providers: [],
  selection: null,
  busy: false,
  error: null,
  refresh: () => {},
  select: async () => {},
  startChat: async () => {}
}

function CachedModels(): React.JSX.Element {
  const [model, setModel] = useState('gemini-4-neon')
  const [effort, setEffort] = useState('high')
  const modelOption: SessionOptionDescriptor = {
    id: 'model',
    label: 'Model',
    category: 'model',
    transport: 'agent-session',
    settable: true,
    valueSource: 'applied',
    kind: { type: 'select', currentValue: model, choices: models }
  }
  const effortOption: SessionOptionDescriptor = {
    id: 'effort',
    label: 'Thinking Level',
    category: 'thought_level',
    transport: 'agent-session',
    settable: true,
    valueSource: 'applied',
    kind: {
      type: 'select',
      currentValue: effort,
      choices: ['low', 'medium', 'high', 'xhigh'].map((value) => ({ value, label: value }))
    }
  }
  return (
    <div className="native-chat-appearance flex h-[520px] justify-center pt-4">
      <div className="h-fit [&>button:first-child]:hidden">
        <NativeChatSessionOptionPopover
          ccSwitch={native}
          model={modelOption}
          options={model === 'gemini-4-neon' ? [modelOption, effortOption] : [modelOption]}
          onPickModel={async (value) => setModel(value)}
          onDemandModels={() => {}}
          isWorking={false}
          pendingIds={new Set()}
          request={null}
          onSet={(_, value) => typeof value === 'string' && setEffort(value)}
          onAction={() => {}}
        />
      </div>
      <output className="sr-only" data-fixture-state={JSON.stringify({ model, effort })} />
    </div>
  )
}

export const cached = defineFixture({
  width: 760,
  setup: () => setRendererUiLanguage('zh'),
  render: () => <CachedModels />
})

export const openMenu = defineFixture({
  width: 760,
  setup: () => setRendererUiLanguage('zh'),
  render: () => (
    <div className="native-chat-appearance flex h-[520px] justify-center pt-4">
      <div className="h-fit">
        <NativeChatSessionOptionPopover
          agent="antigravity"
          ccSwitch={{ ...native, currentClientApp: 'antigravity' }}
          model={{
            id: 'model',
            label: 'Model',
            category: 'model',
            transport: 'agent-session',
            settable: true,
            valueSource: 'applied',
            kind: { type: 'select', currentValue: 'gemini-4-neon', choices: models }
          }}
          options={[
            {
              id: 'effort',
              label: 'Thinking Level',
              category: 'thought_level',
              transport: 'agent-session',
              settable: true,
              valueSource: 'applied',
              kind: {
                type: 'select',
                currentValue: 'high',
                choices: ['low', 'medium', 'high', 'xhigh'].map((value) => ({
                  value,
                  label: value
                }))
              }
            }
          ]}
          onPickModel={async () => {}}
          onDemandModels={() => {}}
          isWorking={false}
          pendingIds={new Set()}
          request={null}
          onSet={() => {}}
          onAction={() => {}}
        />
      </div>
    </div>
  ),
  interact: async (frame) => {
    frame.querySelector<HTMLButtonElement>('[data-variant="model-picker"]')?.click()
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  }
})
