import { Brain, Image as ImageIcon, Layers, Zap } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'

// Display metadata from the supplied picker applies only to exact model IDs already in the catalog.
const imageAndReasoning = new Set([
  'gpt-5.6-sol',
  'gpt-5.6-terra',
  'gpt-5.5',
  'claude-opus-5',
  'claude-sonnet-5',
  'grok-4.6',
  'grok-4.20',
  'grok-4.5',
  'gemini-3.8-flash',
  'gemini-3.1-pro'
])
const imageOnly = new Set(['gpt-5.6-luna', 'claude-haiku-4.5', 'gemini-3.1-flash-image'])
const fastModels = new Set([
  'gpt-5.6-terra',
  'gpt-5.6-luna',
  'gpt-6-astra',
  'claude-haiku-4.5',
  'gemini-3.8-flash',
  'deepseek-flash'
])

function CapabilityPill({
  icon,
  label
}: {
  icon: React.ReactNode
  label: string
}): React.JSX.Element {
  return (
    <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full border border-border/80 bg-muted/50 px-2 text-[11px] leading-none font-medium text-muted-foreground">
      {icon}
      <span>{label}</span>
    </span>
  )
}

export function NativeChatModelCapabilities({
  model,
  hasEffort
}: {
  model: string
  hasEffort: boolean
}) {
  const t = useTranslate()
  const both = imageAndReasoning.has(model)
  const reasoning = both || hasEffort
  const fast = fastModels.has(model)
  const image = both || imageOnly.has(model)
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center gap-1.5">
      {reasoning && (
        <CapabilityPill
          icon={<Brain className="size-3 text-foreground/75" />}
          label={t('modelRoute.capability.thinking', 'Thinking')}
        />
      )}
      {fast && (
        <CapabilityPill
          icon={<Zap className="size-3 text-amber-600/85 dark:text-amber-400/85" />}
          label={t('modelRoute.capability.fast', 'Fast')}
        />
      )}
      {!fast && (
        <CapabilityPill
          icon={<Layers className="size-3 text-muted-foreground" />}
          label={t('modelRoute.capability.tools', 'Tools')}
        />
      )}
      {image && !reasoning && (
        <CapabilityPill
          icon={<ImageIcon className="size-3 text-muted-foreground" />}
          label={t('components.native-chat.transcript.imageFallback', 'Image')}
        />
      )}
    </span>
  )
}
