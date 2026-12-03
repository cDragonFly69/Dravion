import { ChevronDown, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Toggle, toggleVariants } from '@/components/ui/toggle'
import { cn } from '@/lib/class-names'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import type {
  SessionOptionDescriptor,
  SessionOptionValue
} from '../../../../../../../shared/native-chat/input/native-chat-session-options'
import {
  nativeChatSessionChoiceLabel,
  nativeChatSessionOptionDisabledReason
} from '../../../../../../../shared/native-chat/input/session-options/native-chat-session-option-labels'
import {
  loneFastTier,
  nativeChatFastModeState,
  speedButtonTiers
} from '../../../../../../../shared/native-chat/input/session-options/native-chat-session-speed-tiers'
import { sayNativeChatSessionOptionTranslated as say } from './native-chat-session-option-labels-text'

export function isNativeChatSpeedOption(descriptor: SessionOptionDescriptor): boolean {
  return (
    (descriptor.id === 'fastMode' && descriptor.kind.type === 'boolean') ||
    (!descriptor.action && speedButtonTiers(descriptor) !== null)
  )
}

export function NativeChatSessionSpeedButton(props: {
  descriptor?: SessionOptionDescriptor
  gone?: boolean
  presentation?: 'chip' | 'rail' | 'footer'
  disabled: boolean
  onSet: (value: SessionOptionValue) => void
  onAction?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const { descriptor, gone = false, disabled, onSet, onAction } = props
  const rail = props.presentation === 'rail'
  const footer = props.presentation === 'footer'
  const speed = descriptor ? speedButtonTiers(descriptor) : null
  const only = speed ? loneFastTier(speed.tiers) : undefined
  const current = gone ? undefined : descriptor?.kind.currentValue
  const picked = speed?.tiers.find((choice) => choice.value === current)
  const shown = picked ?? (current === speed?.standard.value ? speed?.standard : undefined)
  const nameOf = (choice: NonNullable<typeof shown>) =>
    nativeChatSessionChoiceLabel(choice, say, 'serviceTier')
  const label = speed && !only ? say('speed') : say('fast')
  const reason = descriptor
    ? nativeChatSessionOptionDisabledReason(descriptor.disabledReason, say)
    : t('modelRoute.noFast', 'This model has no adjustable fast mode')
  const off = disabled || !descriptor?.settable || gone
  const variant = rail ? 'rail' : 'chip'
  const size = rail ? 'icon' : 'xs'
  const fastActive = !gone && nativeChatFastModeState(descriptor) === true
  const icon = (
    <Zap className={rail ? 'size-5' : 'size-3'} fill={fastActive ? 'currentColor' : 'none'} />
  )
  let control: React.ReactNode
  if (footer && descriptor && (descriptor.kind.type === 'boolean' || only)) {
    control = (
      <div className="flex items-center gap-2">
        <Zap
          aria-hidden
          className={cn(
            'size-4.5 transition-colors',
            fastActive ? 'text-amber-400' : 'text-foreground/85'
          )}
          fill={fastActive ? 'currentColor' : 'none'}
        />
        <Switch
          aria-label={label}
          checked={fastActive}
          disabled={off}
          className="h-6 w-11 border border-border/80 bg-muted/70 p-0.5 data-[state=checked]:border-ai-action-accent data-[state=checked]:bg-ai-action-accent"
          thumbClassName="size-4.5 bg-white shadow-sm data-[state=checked]:translate-x-5"
          onCheckedChange={(pressed) =>
            onSet(only && speed ? (pressed ? only.value : speed.standard.value) : pressed)
          }
        />
      </div>
    )
  } else if (!descriptor || descriptor.action) {
    control = (
      <Button
        variant={rail ? 'model-rail' : 'ghost'}
        size={rail ? 'icon-lg' : 'xs'}
        aria-label={label}
        disabled={off || !onAction}
        onClick={onAction}
      >
        {icon}
        {!rail ? label : null}
      </Button>
    )
  } else if (descriptor.kind.type === 'boolean' || only) {
    control = (
      <Toggle
        variant={variant}
        size={size}
        aria-label={label}
        pressed={fastActive}
        disabled={off}
        onPressedChange={(pressed) =>
          onSet(only && speed ? (pressed ? only.value : speed.standard.value) : pressed)
        }
      >
        {icon}
        {!rail ? label : null}
      </Toggle>
    )
  } else if (speed) {
    control = (
      <DropdownMenu>
        <DropdownMenuTrigger asChild disabled={off}>
          <button
            type="button"
            aria-label={shown ? `${label}: ${nameOf(shown)}` : label}
            // A menu trigger's data-state names open, not on, so pressed rides on data-pressed.
            data-pressed={fastActive}
            className={toggleVariants({ variant, size })}
          >
            {rail || fastActive ? icon : null}
            {!rail ? (
              <>
                {shown ? nameOf(shown) : label}
                <ChevronDown className="size-3 opacity-70" />
              </>
            ) : null}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" collisionPadding={8} className="min-w-56">
          <DropdownMenuRadioGroup
            aria-label={label}
            value={shown?.value ?? ''}
            onValueChange={onSet}
          >
            {[speed.standard, ...speed.tiers].map((choice) => (
              <DropdownMenuRadioItem key={choice.value} value={choice.value}>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span>{nameOf(choice)}</span>
                  {choice.description ? (
                    <span className="text-xs text-muted-foreground">{choice.description}</span>
                  ) : null}
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }
  return rail || footer ? (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex">{control}</span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        {off && reason ? reason : shown ? `${label}: ${nameOf(shown)}` : label}
      </TooltipContent>
    </Tooltip>
  ) : (
    <>{control}</>
  )
}
