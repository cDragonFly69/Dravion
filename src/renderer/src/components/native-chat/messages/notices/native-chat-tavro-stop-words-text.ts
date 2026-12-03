import { translate } from '@/i18n/i18n'
import {
  NATIVE_CHAT_TAVRO_STOP_COPY as COPY,
  type NativeChatTavroStopCopyId,
  type NativeChatTavroStopSay
} from '../../../../../../shared/native-chat/transcript/continuation/native-chat-tavro-stop-words'

const PIECES: Record<NativeChatTavroStopCopyId, (machine: string | undefined) => string> = {
  update: (machine) =>
    translate('components.native-chat.notices.tavroStopUpdate', COPY.update, { machine }),
  quit: (machine) =>
    translate('components.native-chat.notices.tavroStopQuit', COPY.quit, { machine }),
  crash: (machine) =>
    translate('components.native-chat.notices.tavroStopCrash', COPY.crash, { machine }),
  remote: (machine) =>
    translate('components.native-chat.notices.tavroStopRemote', COPY.remote, { machine }),
  canContinue: () =>
    translate('components.native-chat.notices.tavroStopCanContinue', COPY.canContinue),
  unnamedServer: () =>
    translate('components.native-chat.notices.tavroStopUnnamedServer', COPY.unnamedServer)
}

export const sayNativeChatTavroStopTranslated: NativeChatTavroStopSay = (id, machine) =>
  PIECES[id](machine)
