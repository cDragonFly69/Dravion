import type { NativeChatTavroStopSay } from '../../../../../../src/shared/native-chat/transcript/continuation/native-chat-tavro-stop-words'
import type { Translate } from '../../../../i18n/mobile-i18n'

export function nativeChatTavroStopSay(t: Translate): NativeChatTavroStopSay {
  return (id, machine) => {
    const copy = {
      update: () =>
        t(
          'chat.tavroStop.update',
          'Tavro on {{machine}} restarted for an update while this response was in progress.',
          { machine }
        ),
      quit: () =>
        t(
          'chat.tavroStop.quit',
          'Tavro on {{machine}} was closed while this response was in progress.',
          { machine }
        ),
      crash: () =>
        t(
          'chat.tavroStop.crash',
          'Tavro on {{machine}} stopped unexpectedly while this response was in progress.',
          { machine }
        ),
      remote: () =>
        t(
          'chat.tavroStop.remote',
          'Tavro on {{machine}} stopped while this response was in progress.',
          { machine }
        ),
      canContinue: () => t('chat.tavroStop.canContinue', 'You can continue in this conversation.'),
      unnamedServer: () => t('chat.tavroStop.unnamedServer', 'the remote server')
    }
    return copy[id]()
  }
}
