// This window's Tavro account, signed in or out, for tests and screenshots of what waits on sign-in.
import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import type { TavroProfileAuthStatus } from '../../../../shared/tavro-profiles/tavro-profiles'
import type { NativeChatBotKickoffView } from '../native-chat/native-chat-bot-kickoff-view'

export const TAVRO_CONNECTED: TavroProfileAuthStatus = {
  activeProfileId: 'p1',
  configured: true,
  state: 'connected',
  persistence: 'encrypted'
}
export const TAVRO_SIGNED_OUT: TavroProfileAuthStatus = { ...TAVRO_CONNECTED, state: 'local' }

/** Sign in as the browser would finish it: `before` runs, then the window is signed in. */
export function tavroSignIn(before?: () => unknown): AppState['connectCurrentTavroProfile'] {
  return async () => {
    await before?.()
    useAppStore.setState({ tavroProfileAuthStatus: TAVRO_CONNECTED })
    return { status: 'connected', auth: TAVRO_CONNECTED, activeProfileId: 'p1', profiles: [] }
  }
}

/** A bot chat that takes every send. */
export function chatTakingSends(
  send: (text: string) => Promise<boolean>
): NativeChatBotKickoffView {
  return {
    live: false,
    send,
    sendBlockedReason: () => undefined,
    bot: null,
    sessionId: 'chat-1',
    firstScreen: null,
    firstKickoffId: null
  }
}
