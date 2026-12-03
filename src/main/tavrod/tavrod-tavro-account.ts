import { getAppEnvironment } from '../../shared/app-lifecycle/app-environment'
import { botAccountSwitchBlocker } from '../bots/bot-account-switch-blocker'
import { TavroAccountService } from '../tavro-profiles/tavro-account-service'
import { flushUnsavedCloudSessions } from '../tavro-profiles/cloud-session/profile-cloud-session-owner'
import { installTavroServerSignIn, TavroServerSignIn } from '../tavro-profiles/tavro-server-sign-in'
import { GoogleConnect, installGoogleConnect } from '../google/google-connect'
import type { BotController } from '../bots/bot-controller'
import type { ConnectorCloud } from '../connector-cloud/connector-cloud'
import type { TavrodRelay } from './tavrod-relay'
import type { BackendServiceCleanup } from '../backend/service-composition'
import { tavrodServedProfileId } from './tavrod-served-profile'
import type * as TavrodConnector from './tavrod-connector'
import { scheduleTeamPolicyRefresh } from '../tavro-profiles/cloud-auth/team-policy-refresh'

/** The daemon's relay host and its Tavro account, which signs the relay in and out. */
export async function installTavrodRelayAndAccount(
  runtime: Parameters<typeof installTavrodTavroAccount>[0],
  registerCleanup: (cleanup: BackendServiceCleanup) => void
): Promise<TavrodRelay> {
  const { createTavrodRelay } = await import('./tavrod-relay')
  const relay = createTavrodRelay(registerCleanup)
  installTavrodTavroAccount(runtime, relay, registerCleanup)
  return relay
}

/** The daemon's connector host, loaded on first use like its relay. */
export async function installTavrodConnectorHost(
  ...args: Parameters<typeof TavrodConnector.installTavrodConnector>
): Promise<ReturnType<typeof TavrodConnector.installTavrodConnector>> {
  const { installTavrodConnector } = await import('./tavrod-connector')
  return installTavrodConnector(...args)
}

/** tavrod's Tavro account: signed in only through a client that relays the code, never a browser here. */
export function installTavrodTavroAccount(
  runtime: {
    bots: Pick<BotController, 'list'>
    serveTavroProfile: (profileId: string) => void
    getConnectorCloud: () => Pick<
      ConnectorCloud,
      'accountChanged' | 'signOutStarted' | 'signOutFinished' | 'signedIn'
    > | null
  },
  relay: Pick<TavrodRelay, 'accountChanged' | 'signOutStarted'>,
  registerCleanup: (cleanup: BackendServiceCleanup) => void,
  /** The profile tavrod serves, chosen at startup. */
  profileId = tavrodServedProfileId()
): void {
  if (profileId) {
    runtime.serveTavroProfile(profileId)
  }
  const account = new TavroAccountService({
    openBrowser: async () => {
      throw new Error(
        'This server has no browser. Sign it in from a paired client or `tavro auth login`.'
      )
    },
    accountBoundLinks: botAccountSwitchBlocker({
      bots: () => runtime.bots,
      profileId: () => profileId
    }),
    // A sign-out or switch on this server stops its relay and connector at once, as on the desktop.
    hooks: {
      onAuthMutation: () => {
        relay.accountChanged()
        runtime.getConnectorCloud()?.accountChanged()
      },
      onSignedIn: () => runtime.getConnectorCloud()?.signedIn(),
      onBeforeSignOut: () => {
        relay.signOutStarted()
        runtime.getConnectorCloud()?.signOutStarted()
      },
      onAfterSignOut: () => runtime.getConnectorCloud()?.signOutFinished()
    }
  })
  const server = new TavroServerSignIn({ account })
  installTavroServerSignIn(server)
  server.startDailyRefresh()
  registerCleanup(scheduleTeamPolicyRefresh(account))
  // A rotation saved only in memory would be replayed after restart and end the session family.
  getAppEnvironment().onWillQuit(flushUnsavedCloudSessions)
  registerCleanup(() => installTavroServerSignIn(null))
  // No browser here: Google sign-in prints its link and takes the pasted address, or a paired desktop's.
  installGoogleConnect(new GoogleConnect())
  registerCleanup(() => installGoogleConnect(null))
}
