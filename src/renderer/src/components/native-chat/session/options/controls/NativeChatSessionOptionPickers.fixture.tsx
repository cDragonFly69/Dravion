import { useState } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { defineFixture } from '@/component-fixtures/component-fixture'
import { useAppStore } from '@/store'
import type { SessionOptionDescriptor } from '../../../../../../../shared/native-chat/input/native-chat-session-options'
import type { CcSwitchRoute } from '../../../../../../../shared/cc-switch/cc-switch-types'
import { NativeChatSessionOptionPickers } from './NativeChatSessionOptionPickers'
import { NativeChatSessionOptionPopover } from './NativeChatSessionOptionPopover'

const models = [
  { value: 'gpt-6.2-astra', label: 'gpt-6.2-astra' },
  { value: 'gpt-6-astra', label: 'gpt-6-astra' }
]
const levels = ['low', 'medium', 'high', 'max']
const codexLevels = ['low', 'medium', 'high', 'xhigh', 'max', 'ultra']
const providerId = `ccs-${'b'.repeat(64)}`
const provider = {
  id: providerId,
  name: 'Fixture API',
  authentication: 'api' as const,
  current: false,
  models: models.map(({ value, label }) => ({
    id: value,
    label,
    configured: true as const,
    reasoningLevels: levels
  }))
}
const otherProvider = { ...provider, id: `ccs-${'c'.repeat(64)}`, name: 'Second API' }
const snapshot: SessionOptionDescriptor[] = [
  {
    id: 'model',
    label: 'Model',
    category: 'model',
    transport: 'agent-session',
    settable: true,
    valueSource: 'applied',
    kind: { type: 'select', currentValue: models[0].value, choices: models }
  },
  {
    id: 'effort',
    label: 'Effort',
    category: 'thought_level',
    transport: 'agent-session',
    settable: true,
    valueSource: 'applied',
    kind: {
      type: 'select',
      currentValue: 'max',
      choices: levels.map((value) => ({ value, label: value }))
    }
  }
]

function NativePickerFixture({
  noEffort = false,
  speed,
  trigger,
  locked = false,
  fail = false
}: {
  noEffort?: boolean
  speed?: 'claude' | 'codex' | 'tiers'
  trigger?: 'default' | 'reported' | 'picked'
  locked?: boolean
  fail?: boolean
}) {
  const speedOption: SessionOptionDescriptor | undefined = speed
    ? {
        id: speed === 'claude' ? 'fastMode' : 'serviceTier',
        label: 'Speed',
        category: 'mode',
        transport: 'agent-session',
        settable: !locked,
        valueSource: 'applied',
        kind:
          speed === 'claude'
            ? { type: 'boolean', currentValue: false }
            : {
                type: 'select',
                currentValue: trigger ? 'fast' : 'default',
                choices: [
                  { value: 'default', label: 'Standard' },
                  { value: 'fast', label: 'Fast' },
                  ...(speed === 'tiers' ? [{ value: 'flex', label: 'Flex' }] : [])
                ]
              }
      }
    : undefined
  const model: SessionOptionDescriptor = trigger
    ? {
        ...snapshot[0],
        valueSource: trigger === 'default' ? 'default' : 'reported',
        ...(trigger === 'picked' ? { modelPicked: true } : {}),
        kind: {
          type: 'select',
          currentValue: 'gpt-5.6-sol',
          choices: [{ value: 'gpt-5.6-sol', label: 'GPT-5.6 Sol' }, ...models]
        }
      }
    : snapshot[0]
  const effort: SessionOptionDescriptor = trigger
    ? {
        ...snapshot[1],
        kind: {
          type: 'select',
          currentValue: 'max',
          choices: ['minimal', ...levels].map((value) => ({ value, label: value }))
        }
      }
    : snapshot[1]
  const [options, setOptions] = useState([
    model,
    ...(noEffort ? [] : [effort]),
    ...(speedOption ? [speedOption] : [])
  ])
  return (
    <div
      className={
        trigger
          ? 'native-chat-appearance flex min-h-[53px] flex-col bg-background px-[18px] pt-[6px] dark:bg-[#090812] [&>div>button:first-of-type]:hidden'
          : 'native-chat-appearance flex min-h-[480px] flex-col justify-end gap-3 bg-background p-4'
      }
    >
      <Toaster />
      {!trigger && (
        <textarea
          aria-label="Draft"
          defaultValue="Preserve this draft"
          className="rounded-md bg-input p-3"
        />
      )}
      <NativeChatSessionOptionPickers
        surface={{
          getSnapshot: () => options,
          subscribe: () => () => {},
          setOption: async (id, value) => {
            if (fail) {
              throw new Error('Synthetic speed refusal')
            }
            const next = options.map((option) =>
              option.id !== id
                ? option
                : option.kind.type === 'select' && typeof value === 'string'
                  ? {
                      ...option,
                      ...(option.id === 'model' ? { modelPicked: true as const } : {}),
                      kind: { ...option.kind, currentValue: value }
                    }
                  : option.kind.type === 'boolean' && typeof value === 'boolean'
                    ? { ...option, kind: { ...option.kind, currentValue: value } }
                    : option
            )
            setOptions(next)
            return { snapshot: next }
          },
          invokeAction: async () => ({ snapshot: options })
        }}
        snapshot={options}
        isWorking={false}
      />
      <output
        data-fixture-state={JSON.stringify(
          options.map(({ id, kind }) => ({ id, value: kind.currentValue }))
        )}
        className="sr-only"
      />
    </div>
  )
}

function RoutedPickerFixture({
  locked = false,
  fail = false,
  app = 'codex',
  modelId = 'deepseek-flash'
}: {
  locked?: boolean
  fail?: boolean
  app?: 'claude' | 'codex'
  modelId?: string
}) {
  const currentModel = app === 'claude' ? modelId : models[0].value
  const [route, setRoute] = useState<CcSwitchRoute | null>({
    app,
    providerId,
    model: currentModel,
    effort: modelId === 'claude-sonnet-5' ? 'high' : 'max'
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="native-chat-appearance flex min-h-[480px] flex-col justify-end gap-3 bg-background p-4">
      <textarea
        aria-label="Draft"
        defaultValue="Preserve this draft"
        className="rounded-md bg-input p-3"
      />
      <div className="flex min-w-0 items-center gap-1">
        <NativeChatSessionOptionPopover
          ccSwitch={{
            app,
            available: true,
            providers: [provider, otherProvider],
            busy,
            error,
            selection: { route, canChange: !locked, modelPicked: true },
            refresh: () => {},
            select: async (next) => {
              setBusy(true)
              try {
                if (fail) {
                  setError('Synthetic provider refusal')
                  throw new Error('Synthetic provider refusal')
                }
                setRoute(next)
              } finally {
                setBusy(false)
              }
            },
            startChat: async () => {}
          }}
          onPickModel={async () => {}}
          model={snapshot[0]}
          options={snapshot}
          isWorking={locked}
          pendingIds={new Set()}
          request={null}
          onSet={() => {}}
          onAction={() => {}}
        />
      </div>
      <output data-fixture-state={JSON.stringify(route)} className="sr-only" />
    </div>
  )
}

export const native = defineFixture({ width: 420, render: () => <NativePickerFixture /> })
export const narrow = defineFixture({ width: 280, render: native.render })
export const triggerDefault = defineFixture({
  width: 296,
  setup: () => {
    const { settings } = useAppStore.getState()
    if (settings) {
      useAppStore.setState({ settings: { ...settings, uiLanguage: 'en' } })
    }
  },
  render: () => <NativePickerFixture trigger="default" speed="codex" />
})
export const triggerReported = defineFixture({
  ...triggerDefault,
  render: () => <NativePickerFixture trigger="reported" speed="codex" />
})
export const triggerPicked = defineFixture({
  ...triggerDefault,
  render: () => <NativePickerFixture trigger="picked" speed="codex" />
})
export const triggerNarrow = defineFixture({ ...triggerPicked, width: 232 })
export const claudeFast = defineFixture({
  width: 420,
  render: () => <NativePickerFixture speed="claude" />
})
export const codexFast = defineFixture({
  width: 420,
  render: () => <NativePickerFixture speed="codex" />
})
export const speedTiers = defineFixture({
  width: 420,
  render: () => <NativePickerFixture speed="tiers" />
})
export const speedLocked = defineFixture({
  width: 420,
  render: () => <NativePickerFixture speed="codex" locked />
})
export const speedRefused = defineFixture({
  width: 420,
  render: () => <NativePickerFixture speed="codex" fail />
})
export const noEffort = defineFixture({
  width: 420,
  render: () => <NativePickerFixture noEffort />
})
export const routed = defineFixture({
  width: 680,
  setup: () =>
    Reflect.set(window.api, 'ccSwitch', {
      officialModels: async ({ app }: { app: 'claude' | 'codex' }) => ({
        models:
          app === 'claude'
            ? [{ id: 'deepseek-flash', label: 'deepseek-flash', reasoningLevels: [] }]
            : provider.models,
        error: null,
        nextCheckAt: Date.now() + 24 * 60 * 60_000
      }),
      accounts: async () => [],
      list: async () => [],
      models: async ({ app }: { app: 'claude' | 'codex' }) => {
        if (app === 'claude') {
          return [
            {
              id: 'deepseek-flash',
              label: 'deepseek-flash',
              reasoningLevels: ['low', 'high', 'max']
            },
            { id: 'claude-sonnet-5', label: 'claude-sonnet-5', reasoningLevels: ['low', 'high'] }
          ]
        }
        const id = models[0].value
        return [{ id, label: id, reasoningLevels: codexLevels }]
      }
    }),
  render: () => <RoutedPickerFixture />
})
export const locked = defineFixture({ ...routed, render: () => <RoutedPickerFixture locked /> })
export const refused = defineFixture({ ...routed, render: () => <RoutedPickerFixture fail /> })
export const routedNarrow = defineFixture({ ...routed, width: 280 })
export const routedEffortSlider = defineFixture({ ...routed })
export const deepseekEffortSlider = defineFixture({
  ...routed,
  render: () => <RoutedPickerFixture app="claude" />
})
export const claudeEffortSlider = defineFixture({
  ...routed,
  render: () => <RoutedPickerFixture app="claude" modelId="claude-sonnet-5" />
})
const openModelPicker = async (frame: HTMLElement) => {
  frame.querySelector<HTMLButtonElement>('button[data-model-picked]')?.click()
  await new Promise((resolve) => setTimeout(resolve, 300))
}
export const providerBesideEffort = defineFixture({
  ...routed,
  width: 780,
  interact: openModelPicker
})
export const providerSourcesOpen = defineFixture({
  ...routed,
  width: 780,
  interact: async (frame) => {
    await openModelPicker(frame)
    document.querySelector<HTMLButtonElement>('[data-provider-field] button')?.click()
    await new Promise((resolve) => setTimeout(resolve, 300))
  }
})
