import type { AgentSessionTavroStopCause } from '../../../agent-session/lifecycle/stopping/agent-session-tavro-stop'
import { joinSentences } from '../../../text/sentence-joining'

/** English pieces; desktop translates each with the same fallback, the phone keeps English. */
export const NATIVE_CHAT_TAVRO_STOP_COPY = {
  update: 'Tavro on {{machine}} restarted for an update while this response was in progress.',
  quit: 'Tavro on {{machine}} was closed while this response was in progress.',
  crash: 'Tavro on {{machine}} stopped unexpectedly while this response was in progress.',
  // A remote graceful stop is a server stop or a shared desktop's quit; "stopped" is true of both.
  remote: 'Tavro on {{machine}} stopped while this response was in progress.',
  canContinue: 'You can continue in this conversation.',
  unnamedServer: 'the remote server'
} as const

export type NativeChatTavroStopCopyId = keyof typeof NATIVE_CHAT_TAVRO_STOP_COPY
export type NativeChatTavroStopSay = (id: NativeChatTavroStopCopyId, machine?: string) => string

export const sayNativeChatTavroStopEnglish: NativeChatTavroStopSay = (id, machine) =>
  machine === undefined
    ? NATIVE_CHAT_TAVRO_STOP_COPY[id]
    : NATIVE_CHAT_TAVRO_STOP_COPY[id].replace('{{machine}}', () => machine)

/** Base wording on host continuation support so the sentence stays stable as the button changes. */
export function nativeChatTavroStopRowText(
  cause: AgentSessionTavroStopCause,
  machine: string,
  options: { continueAvailable: boolean; remoteHost: boolean },
  say: NativeChatTavroStopSay = sayNativeChatTavroStopEnglish
): string {
  const stopped = say(cause === 'quit' && options.remoteHost ? 'remote' : cause, machine)
  return options.continueAvailable ? stopped : joinSentences([stopped, say('canContinue')])
}
