import { useEffect, useState } from 'react'
import { defineFixture } from '@/component-fixtures/component-fixture'
import { NativeChatModelIcon } from '@/components/native-chat/session/options/controls/NativeChatModelIcon'
import { NativeChatPickerTrigger } from '@/components/native-chat/session/options/controls/NativeChatPickerTrigger'
import { Button } from './button'
import { EffortSlider } from './effort-slider'
import { ModelPickerEffortMeter } from './model-picker-thinking'
import { Popover } from './popover'
import { TooltipProvider } from './tooltip'

const levels = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'default', label: 'Default', shortLabel: 'Recommended' },
  { value: 'high', label: 'High' },
  { value: 'xhigh', label: 'Extra' },
  { value: 'max', label: 'Max' },
  { value: 'ultracode', label: 'Ultracode' }
]

function EffortFixture({
  initial = 'medium',
  reject = false,
  disabled = false,
  delay = false,
  empty = false
}: {
  initial?: string
  reject?: boolean
  disabled?: boolean
  delay?: boolean
  empty?: boolean
}) {
  const [value, setValue] = useState(initial)
  const [pending, setPending] = useState<string | null>(null)
  const [writes, setWrites] = useState<string[]>([])
  const [locked, setLocked] = useState(disabled)
  useEffect(() => {
    if (!pending) {
      return
    }
    const timer = setTimeout(() => {
      setValue(pending)
      setPending(null)
    }, 200)
    return () => clearTimeout(timer)
  }, [pending])
  return (
    <div className="flex flex-col items-center gap-4 p-6">
      <EffortSlider
        levels={empty ? [] : levels}
        value={value}
        label="Thinking"
        disabled={locked || pending !== null}
        disabledReason={empty ? 'No adjustable level' : locked ? 'Read only' : undefined}
        onValueChange={(next) => {
          setWrites((previous) => [...previous, next])
          if (reject) {
            return
          }
          if (delay) {
            setPending(next)
          } else {
            setValue(next)
          }
        }}
      />
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => setValue('low')}>
          External Low
        </Button>
        <Button variant="outline" size="sm" onClick={() => setLocked((previous) => !previous)}>
          Toggle lock
        </Button>
      </div>
      <output
        data-fixture-state={JSON.stringify({ value, writes, pending, locked })}
        className="sr-only"
      />
    </div>
  )
}

export const interactive = defineFixture({ width: 400, render: () => <EffortFixture /> })
export const ultracode = defineFixture({
  ...interactive,
  render: () => <EffortFixture initial="ultracode" />
})
export const rejected = defineFixture({ ...interactive, render: () => <EffortFixture reject /> })
export const delayed = defineFixture({ ...interactive, render: () => <EffortFixture delay /> })
export const disabled = defineFixture({ ...interactive, render: () => <EffortFixture disabled /> })
export const unlisted = defineFixture({
  ...interactive,
  render: () => <EffortFixture initial="custom-level" />
})
export const empty = defineFixture({ ...interactive, render: () => <EffortFixture empty /> })

const FIVE_TIERS = [
  { value: 'low', label: 'Low', note: '浅蓝常亮' },
  { value: 'medium', label: 'Medium', note: '经典蓝常亮' },
  { value: 'high', label: 'High', note: '靛蓝微光' },
  { value: 'xhigh', label: 'Extra High', note: '淡紫色微光' },
  { value: 'max', label: 'Max', note: '紫色呼吸光 + 光晕' }
] as const

const TRIGGER_CASES = [
  {
    key: 'compact',
    model: 'gpt-6.1-sol',
    label: 'GPT-6.1-Sol',
    sourceLabel: 'Kernex',
    effortLabel: 'High',
    effortValue: 'high'
  },
  {
    key: 'long-email',
    model: 'gpt-6.1-sol',
    label: 'GPT-6.1-Sol',
    sourceLabel: 'c1762035794@gmail.com',
    effortLabel: 'Medium',
    effortValue: 'medium'
  },
  {
    key: 'long-model-and-email',
    model: 'claude-sonnet-4-6-20260514',
    label: 'claude-sonnet-4-6-20260514',
    sourceLabel: 'c1762035794@gmail.com',
    effortLabel: 'Extra high',
    effortValue: 'xhigh'
  },
  {
    key: 'gemini',
    model: 'gemini-3.5-pro-preview',
    label: 'Gemini 3.5 Pro Preview',
    sourceLabel: 'my.gemini.account@gmail.com',
    effortLabel: 'Max',
    effortValue: 'max'
  },
  {
    key: 'fixed-standard',
    model: 'claude-haiku-4-5',
    label: 'Claude Haiku 4.5',
    sourceLabel: 'Anthropic',
    effortLabel: 'Standard',
    effortValue: undefined
  }
] as const

export const tieredShowcase = defineFixture({
  width: 560,
  render: () => (
    <TooltipProvider>
      <div className="space-y-4 bg-background p-5 text-foreground">
        <div className="divide-y divide-border/60 rounded-xl border border-border bg-card px-3">
          {FIVE_TIERS.map((tier) => (
            <div key={tier.value} className="flex items-center justify-between py-2.5">
              <div className="flex items-center gap-3">
                <span className="grid size-7 place-items-center rounded-md border border-border/70 bg-muted/60">
                  <ModelPickerEffortMeter levels={FIVE_TIERS} value={tier.value} />
                </span>
                <span className="text-sm font-medium">{tier.label}</span>
              </div>
              <span className="text-xs text-muted-foreground">{tier.note}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {TRIGGER_CASES.map((item) => (
            <Popover key={item.key} open={false}>
              <NativeChatPickerTrigger
                icon={<NativeChatModelIcon model={item.model} label={item.label} size={16} />}
                label={item.label}
                model={{
                  picked: true,
                  detail: `${item.sourceLabel} · ${item.effortLabel}`,
                  sourceLabel: item.sourceLabel,
                  effortLabel: item.effortLabel,
                  meter: { choices: FIVE_TIERS, currentValue: item.effortValue }
                }}
                accessibleName={`Model ${item.label} ${item.effortLabel}`}
                tooltipLabel={`${item.label} ${item.sourceLabel} · ${item.effortLabel}`}
                disabled={false}
                disabledReason={null}
                dispatched={false}
                triggerRef={null}
                onOpen={() => {}}
              />
            </Popover>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {FIVE_TIERS.map((tier) => (
            <EffortSlider
              key={tier.value}
              levels={FIVE_TIERS}
              value={tier.value}
              label="Thinking"
              layout="card"
              onValueChange={() => {}}
            />
          ))}
        </div>
      </div>
    </TooltipProvider>
  )
})
