// Whether a bot's Tavro Cloud features wait on this window's Tavro sign-in.
import { useAppStore } from '@/store'
import { useBotHostConnectorStatus } from '@/lib/bot-catalog'
import { tavroCloudNeedsSignIn } from '../../../../shared/bots/host-tavro-sign-in'
import type { TavroProfileAuthStatus } from '../../../../shared/tavro-profiles/tavro-profiles'
import {
  LOCAL_EXECUTION_HOST_ID,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'

function signedOut(status: TavroProfileAuthStatus | null): boolean {
  return status?.state === 'local' || status?.state === 'reconnect-required'
}

/** `useTavroCloudSignedOut` for code outside React. */
export function readTavroCloudSignedOut(hostId: ExecutionHostId = LOCAL_EXECUTION_HOST_ID): boolean {
  return (
    hostId === LOCAL_EXECUTION_HOST_ID && signedOut(useAppStore.getState().tavroProfileAuthStatus)
  )
}

/**
 * Whether Tavro Cloud features of `hostId`'s bots wait on this window's sign-in. Only this computer's:
 * Sign in here signs in this desktop, never a paired server.
 */
export function useTavroCloudSignedOut(hostId: ExecutionHostId = LOCAL_EXECUTION_HOST_ID): boolean {
  return useAppStore(
    (state) => hostId === LOCAL_EXECUTION_HOST_ID && signedOut(state.tavroProfileAuthStatus)
  )
}

/**
 * Whether this computer's bots wait on its Tavro sign-in: signed out, or signed in with a sign-in Tavro
 * Cloud refuses (its bots.list connector status), which only signing in again fixes.
 */
export function useTavroCloudNeedsSignIn(): boolean {
  const signedOut = useTavroCloudSignedOut(LOCAL_EXECUTION_HOST_ID)
  const connector = useBotHostConnectorStatus(LOCAL_EXECUTION_HOST_ID)
  return signedOut || tavroCloudNeedsSignIn(connector)
}
