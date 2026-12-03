/** C7 supplies visible demand; these production probes serve the WSL liveness supervisor. */
import {
  probeThenWatchWslTavrodBridges,
  type WslTavrodBridgeActivity
} from './wsl-tavrod-bridge-activity'
import { pairedRuntimeConnectionFromOffer } from '../../../shared/remote-runtime/pairing/paired-runtime-connection'
import { parsePairingCode } from '../../../shared/remote-runtime/pairing/pairing'
import {
  type TavrodTerminalCensus,
  UNVERIFIABLE_TAVROD_TERMINAL_CENSUS
} from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-terminal-census'
import { requestTavrodTerminalCensus } from '../../managed-server/lifecycle/tavrod-terminal-census-client'
import { subscribeSystemPowerLifecycle } from '../../power/system-power-lifecycle'
import {
  deferUntilWslDistroRunning,
  readSettledConfirmedRunningWslDistros
} from '../discovery/wsl-background-distro-gate'
import type { WslDistroHolder } from '../discovery/wsl-distro-holder-types'
import { readWslGuestIdentity } from '../execution/wsl-guest-process-identity'
import type { WslTavrodConnection } from './wsl-tavrod-connection-types'
import type { WslTavrodConnectionManager } from './wsl-tavrod-connection'
import { defaultWslTavrodEnvironmentId } from './wsl-tavrod-deploy'
import { EXIT_SETTLE_MS } from './wsl-tavrod-liveness-evidence'
import { requireConfirmedRunning } from './wsl-tavrod-connection-errors'
import { WslTavrodLivenessSupervisor } from './wsl-tavrod-liveness-supervisor'
import { createWslTavrodHostTransport } from './wsl-tavrod-host-transport'
import { openWslTavrodWatch } from './wsl-tavrod-watch'
import { isWslHostIdleStopped } from '../host-lifecycle/wsl-host-idle-stop'

function transportFor(distro: string, environmentId = defaultWslTavrodEnvironmentId(distro)) {
  return createWslTavrodHostTransport({
    target: { kind: 'wsl', id: environmentId, distro, label: distro }
  })
}

/** Every session counts (activation time 0): liveness asks how many survived, not how new. */
function collectWslTavrodCensus(connection: WslTavrodConnection): Promise<TavrodTerminalCensus> {
  const offer = parsePairingCode(connection.pairingOffer)
  return offer
    ? requestTavrodTerminalCensus(pairedRuntimeConnectionFromOffer(offer), 0)
    : Promise.resolve(UNVERIFIABLE_TAVROD_TERMINAL_CENSUS)
}

export function createWslTavrodLivenessSupervisor(options: {
  manager: WslTavrodConnectionManager
  bridgeActivity: WslTavrodBridgeActivity
  holder: WslDistroHolder
  hasUserVisibleWork: (distro: string) => boolean | Promise<boolean>
}): WslTavrodLivenessSupervisor {
  return new WslTavrodLivenessSupervisor({
    manager: options.manager,
    readRunning: ({ distro, exitedAt, probedAfter }) => {
      const settled =
        exitedAt === null || exitedAt === undefined ? undefined : exitedAt + EXIT_SETTLE_MS
      return readSettledConfirmedRunningWslDistros(
        distro,
        probedAfter === undefined ? settled : Math.max(settled ?? -Infinity, probedAfter)
      )
    },
    readIdentity: (distro, tavrodPid) => readWslGuestIdentity(transportFor(distro), tavrodPid),
    openWatch: (connection) =>
      probeThenWatchWslTavrodBridges(
        () =>
          openWslTavrodWatch(
            transportFor(connection.distro, connection.environmentId),
            connection.remotePort
          ),
        options.bridgeActivity,
        connection.environmentId
      ),
    collectCensus: collectWslTavrodCensus,
    hasUserVisibleWork: options.hasUserVisibleWork,
    // Registered hosts use the default id; the idle-stop close lands before the exit's settle ends.
    wasIdleStopped: (distro) => isWslHostIdleStopped(defaultWslTavrodEnvironmentId(distro)),
    deferUntilRunning: deferUntilWslDistroRunning,
    requireRunning: async (distro) =>
      requireConfirmedRunning(await readSettledConfirmedRunningWslDistros(distro), distro),
    // Liveness is background work: the holder may re-spawn only into a distro that runs (E9).
    ensureHolder: (distro) =>
      options.holder.ensureHeld(distro, {
        requireRunning: async () =>
          requireConfirmedRunning(await readSettledConfirmedRunningWslDistros(distro), distro)
      }),
    subscribePower: subscribeSystemPowerLifecycle
  })
}
