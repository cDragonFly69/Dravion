import { useState } from 'react'
import { defineFixture } from '../../component-fixtures/component-fixture'
import type { BotAgentSetup } from './BotAgentLaunchPicker'
import { BotApiModelPicker } from './BotApiModelPicker'

const provider = {
  id: `ccs-${'a'.repeat(64)}`,
  name: 'Development API',
  current: true,
  authentication: 'api' as const,
  models: [
    { id: 'custom-model', label: 'Custom model', reasoningLevels: ['low', 'medium', 'high'] }
  ]
}
function Picker({ saved = false, fail = false }: { saved?: boolean; fail?: boolean }) {
  const [value, setValue] = useState<BotAgentSetup>({
    agent: 'codex',
    ...(saved
      ? {
          launch: {
            model: 'custom-model',
            ccSwitch: {
              app: 'codex' as const,
              providerId: provider.id,
              model: 'custom-model',
              effort: 'high'
            }
          }
        }
      : {})
  })
  return (
    <div className="min-h-[420px] bg-background p-4">
      <BotApiModelPicker
        app="codex"
        value={value}
        choices={[{ value: 'gpt-5.5', label: 'GPT-5.5' }]}
        onOpenChange={() => {}}
        onChange={async (next) => {
          if (fail) {
            throw new Error('Fixture: provider selection could not be saved')
          }
          setValue(next)
        }}
      />
    </div>
  )
}
const setup = () => {
  Reflect.set(window.api, 'ccSwitch', { list: async () => [provider], accounts: async () => [] })
}
const open = async (frame: HTMLElement) => {
  frame.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')?.click()
  await new Promise((resolve) => requestAnimationFrame(resolve))
}
export const catalog = defineFixture({
  width: 650,
  setup,
  render: () => <Picker />,
  interact: open
})
export const saved = defineFixture({ width: 380, setup, render: () => <Picker saved /> })
export const selected = defineFixture({
  width: 650,
  setup,
  render: () => <Picker />,
  interact: async (frame) => {
    await open(frame)
    const source = [...document.querySelectorAll<HTMLButtonElement>('button')].find((button) =>
      button.textContent?.includes(provider.name)
    )
    if (!source) {
      throw new Error('Fixture API provider missing')
    }
    source.click()
    await new Promise((resolve) => requestAnimationFrame(resolve))
    const model = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find((row) =>
      row.textContent?.includes('Custom model')
    )
    if (!model) {
      throw new Error('Fixture model missing')
    }
    model.click()
    await new Promise((resolve) => requestAnimationFrame(resolve))
  }
})
