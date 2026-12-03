import { Languages } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { toast } from 'sonner'
import {
  cancelNativeChatDraftTranslation,
  useNativeChatTranslationPending
} from './native-chat-outgoing-translation'
import {
  nativeChatTranslationError,
  observeNativeChatTranslationState,
  useNativeChatTranslationState
} from './native-chat-translation-state'

export function NativeChatTranslationToggle({
  sessionId,
  scope
}: {
  sessionId: string
  scope: string
}) {
  const t = useTranslate()
  const state = useNativeChatTranslationState()
  const working = useNativeChatTranslationPending(sessionId)
  const api = window.api?.nativeChatTranslation
  if (!state || !api) {
    return null
  }
  return (
    <Button
      size="xs"
      variant={state.outgoing ? 'secondary' : 'ghost'}
      aria-pressed={working ? undefined : state.outgoing}
      onClick={() => {
        if (working) {
          cancelNativeChatDraftTranslation(sessionId, scope)
          return
        }
        void api
          .setFlag('outgoing', !state.outgoing)
          .then(observeNativeChatTranslationState, (error: unknown) =>
            toast.error(nativeChatTranslationError(error))
          )
      }}
    >
      <Languages className="size-3.5" aria-hidden />
      {working
        ? t('chatTranslation.cancelTranslation', 'Cancel translation')
        : state.outgoing
          ? t('chatTranslation.enabled', 'Translation on')
          : t('chatTranslation.disabled', 'Translation off')}
    </Button>
  )
}
