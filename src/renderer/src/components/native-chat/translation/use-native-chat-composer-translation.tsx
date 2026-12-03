import { useEffect, useMemo } from 'react'
import type { NativeChatStructuredComposerTransport } from '../composer/submit/native-chat-structured-composer-transport'
import { NativeChatTranslationToggle } from './NativeChatTranslationToggle'
import {
  cancelNativeChatDraftTranslation,
  useNativeChatTranslationPending
} from './native-chat-outgoing-translation'

export function useNativeChatComposerTranslation(
  transport: NativeChatStructuredComposerTransport | undefined,
  scope: string
) {
  const localSessionId = transport?.runtime === 'local' ? transport.sessionId : undefined
  const translating = useNativeChatTranslationPending(localSessionId)
  const translationControl = useMemo(
    () =>
      localSessionId ? (
        <NativeChatTranslationToggle sessionId={localSessionId} scope={scope} />
      ) : undefined,
    [localSessionId, scope]
  )
  useEffect(
    () => () => {
      if (localSessionId) {
        cancelNativeChatDraftTranslation(localSessionId, scope)
      }
    },
    [localSessionId, scope]
  )
  return { localSessionId, translating, translationControl }
}
