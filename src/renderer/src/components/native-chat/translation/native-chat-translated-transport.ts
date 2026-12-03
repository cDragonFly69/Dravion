import { translate } from '@/i18n/i18n'
import { useAppStore } from '@/store'
import type { NativeChatStructuredComposerTransport } from '../composer/submit/native-chat-structured-composer-transport'
import { prepareNativeChatTranslation } from './native-chat-outgoing-translation'
import { nativeChatTranslationError } from './native-chat-translation-state'

export async function prepareNativeChatTranslatedTransport(input: {
  text: string
  scope: string
  transport: NativeChatStructuredComposerTransport
  readTransport: () => NativeChatStructuredComposerTransport | undefined
  isCurrent: () => boolean
}) {
  const { transport, readTransport, isCurrent } = input
  try {
    const translated = await prepareNativeChatTranslation({
      text: input.text,
      scope: input.scope,
      sessionId: transport.sessionId,
      isCurrent,
      canSend: () => {
        const current = readTransport()
        return (
          current?.sessionId === transport.sessionId &&
          !current.sessionPending &&
          !current.sendBlockedReason &&
          !current.sendOut
        )
      }
    })
    const current = readTransport()
    if (
      !translated ||
      !current ||
      current.sessionId !== transport.sessionId ||
      current.sendOut ||
      current.sendBlockedReason !== undefined
    ) {
      return null
    }
    return { ...translated, transport: current }
  } catch (error) {
    if (isCurrent()) {
      transport.onError(nativeChatTranslationError(error), {
        action: {
          label: translate('settings.breadcrumb.settings', 'Settings'),
          onClick: () => {
            const { openSettingsPage, openSettingsTarget } = useAppStore.getState()
            openSettingsPage()
            openSettingsTarget({ pane: 'chat', repoId: null, sectionId: 'chat-translation' })
          }
        }
      })
    }
    return null
  }
}
