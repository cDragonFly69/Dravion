import { useEffect, useId, useRef, type ReactNode } from 'react'
import { usePrefersReducedMotion } from '@/hooks/theme/usePrefersReducedMotion'
import { cn } from '@/lib/class-names'
import { resolveEffortTier } from './effort-tier'
import { RadioGroup, RadioGroupItemSlot } from './radio-group'

type ThinkingLevel = { value: string; label: string; shortLabel?: string }

export function ModelPickerEffortMeter({
  levels,
  value
}: {
  levels: readonly { value: string }[]
  value: string | undefined
}) {
  const reducedMotion = usePrefersReducedMotion()
  const meterRef = useRef<HTMLSpanElement>(null)
  const flashRef = useRef<HTMLSpanElement>(null)
  const ringRef = useRef<HTMLSpanElement>(null)
  const previousTier = useRef<string | null>(null)
  const active = levels.findIndex((level) => level.value === value)
  const tier = active === -1 ? 'off' : resolveEffortTier(value, active, levels.length)

  useEffect(() => {
    const prev = previousTier.current
    previousTier.current = tier
    if (!prev || prev === tier || reducedMotion) {
      return
    }
    const meter = meterRef.current
    const animations: Animation[] = []
    if (tier === 'max') {
      if (meter && typeof meter.animate === 'function') {
        animations.push(
          meter.animate(
            [
              { transform: 'scale(.84)', easing: 'cubic-bezier(.2,1.5,.4,1)' },
              { transform: 'scale(1.22, 1.14)', offset: 0.42, easing: 'cubic-bezier(.2,1.5,.4,1)' },
              { transform: 'scale(1)' }
            ],
            { duration: 520 }
          )
        )
      }
      const flash = flashRef.current
      if (flash && typeof flash.animate === 'function') {
        animations.push(
          flash.animate(
            [
              { opacity: 0.95, transform: 'scale(.35)' },
              { opacity: 0, transform: 'scale(2.1)' }
            ],
            { duration: 550, easing: 'cubic-bezier(.1,.8,.3,1)' }
          )
        )
      }
      const ring = ringRef.current
      if (ring && typeof ring.animate === 'function') {
        animations.push(
          ring.animate(
            [
              { opacity: 0.85, transform: 'scale(.9)' },
              { opacity: 0, transform: 'scale(2.6, 2.2)' }
            ],
            { duration: 750, easing: 'cubic-bezier(.1,.75,.3,1)' }
          )
        )
      }
    } else if (tier === 'xhigh' && meter && typeof meter.animate === 'function') {
      animations.push(
        meter.animate(
          [
            { transform: 'scale(.92)', easing: 'cubic-bezier(.2,1.4,.4,1)' },
            { transform: 'scale(1.1)', offset: 0.45, easing: 'cubic-bezier(.2,1.4,.4,1)' },
            { transform: 'scale(1)' }
          ],
          { duration: 300 }
        )
      )
    }
    return () => {
      for (const animation of animations) {
        animation.cancel()
      }
    }
  }, [tier, reducedMotion])

  if (levels.length < 2) {
    return null
  }
  const filled = active === -1 || value === 'none' || value === 'off' ? 0 : active + 1
  return (
    <span
      ref={meterRef}
      aria-hidden
      data-model-trigger-meter=""
      data-effort-tier={tier}
      className="relative flex shrink-0 items-end gap-px transition-[color,filter] duration-300"
    >
      <span
        ref={flashRef}
        className="pointer-events-none absolute top-1/2 left-1/2 -mt-3 -ml-3 size-6 rounded-full bg-[radial-gradient(circle,var(--lumesec-glint)_0%,color-mix(in_srgb,var(--lumesec)_65%,transparent)_35%,transparent_70%)] opacity-0"
      />
      <span
        ref={ringRef}
        className="pointer-events-none absolute -inset-1 rounded-md border border-lumesec opacity-0"
      />
      {levels.map((level, index) => (
        <span
          key={level.value}
          style={{ height: `${3 + (7 * index) / (levels.length - 1)}px` }}
          className={cn(
            'w-0.5 rounded-sm bg-current transition-opacity duration-200',
            index >= filled && 'opacity-22'
          )}
        />
      ))}
    </span>
  )
}

export function ModelPickerThinking({
  levels,
  value,
  label,
  control,
  disabled,
  disabledReason,
  onValueChange
}: {
  levels: readonly ThinkingLevel[]
  value: string | undefined
  label: string
  control: ReactNode
  disabled: boolean
  disabledReason?: string | null
  onValueChange: (value: string) => void
}) {
  const reasonId = useId()
  const active = levels.findIndex((level) => level.value === value)
  return (
    <div
      data-slot="model-picker-thinking"
      className="flex min-w-0 flex-col gap-2 p-2 sm:flex-row sm:items-center sm:gap-3 sm:px-3 sm:py-2"
    >
      {control}
      {levels.length > 0 ? (
        <RadioGroup
          layout="segmented"
          aria-label={label}
          aria-describedby={disabled && disabledReason ? reasonId : undefined}
          value={active === -1 ? '' : value}
          disabled={disabled}
          orientation="horizontal"
          onValueChange={onValueChange}
          style={{ gridTemplateColumns: `repeat(${levels.length}, minmax(0, 1fr))` }}
        >
          {active !== -1 && (
            <span
              aria-hidden
              style={{
                width: `calc((100% - 0.5rem) / ${levels.length})`,
                transform: `translateX(${active * 100}%)`
              }}
              className="pointer-events-none absolute inset-y-1 left-1 rounded-full bg-popover ring-1 ring-inset ring-border/70 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            />
          )}
          {levels.map((level) => (
            <RadioGroupItemSlot key={level.value} value={level.value}>
              <button
                type="button"
                aria-label={level.label}
                title={level.label}
                data-effort-level={level.value}
                className="relative z-10 min-w-0 cursor-pointer touch-manipulation rounded-full px-1.5 py-1.5 text-center text-2xs leading-none font-medium text-muted-foreground outline-none transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:text-foreground disabled:cursor-not-allowed motion-reduce:transition-none pointer-coarse:min-h-11"
              >
                <span className="block truncate">{level.shortLabel ?? level.label}</span>
              </button>
            </RadioGroupItemSlot>
          ))}
        </RadioGroup>
      ) : (
        <p id={reasonId} className="min-w-0 text-2xs text-muted-foreground">
          {disabledReason}
        </p>
      )}
      {levels.length > 0 && disabledReason && disabled ? (
        <span id={reasonId} className="sr-only">
          {disabledReason}
        </span>
      ) : null}
    </div>
  )
}
