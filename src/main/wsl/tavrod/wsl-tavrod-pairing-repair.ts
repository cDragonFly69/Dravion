/** Use the managed SSH repair gate for refused WSL enrollment: serialize, cap attempts and require the pinned host key. Read new offers inside the local distro. */
import { resolveEnvironment } from '../../../shared/remote-runtime/host-store/runtime-environment-store'
import {
  findWslHostDeployment,
  refreshWslHostPairing
} from '../../../shared/remote-runtime/host-store/runtime-environment-wsl-host-store'
import type { KnownRuntimeEnvironment } from '../../../shared/remote-runtime/host-catalog/runtime-environments'
import { readActiveManagedTavrodReadiness } from '../../managed-server/lifecycle/tavrod-managed-bound-port'
import {
  ManagedTavrodPairingRepairs,
  type ManagedTavrodPairingRepairDeps
} from '../../managed-server/lifecycle/tavrod-managed-pairing-repair'

import { TavrodManagedPairingRepairFailedError } from '../../managed-server/lifecycle/tavrod-managed-pairing-repair-failure'
import { notifyManagedTavrodPairingRepaired } from '../../managed-server/lifecycle/tavrod-managed-pairing-repaired-listener'
import type { WslTavrodHostTarget } from './wsl-tavrod-host-target'
import { type WslTavrodHostTransport, createWslTavrodHostTransport } from './wsl-tavrod-host-transport'
import type { WslTavrodPairingRecovery } from './wsl-tavrod-pairing-identity'

type WslTavrodHostAccess = { target: WslTavrodHostTarget; connection: WslTavrodHostTransport }

export function liveWslTavrodPairingRepairDeps(
  userDataPath: string
): ManagedTavrodPairingRepairDeps<WslTavrodHostAccess> {
  const record = async (environmentId: string) => {
    const found = await findWslHostDeployment(userDataPath, environmentId)
    if (!found) {
      throw new TavrodManagedPairingRepairFailedError('this server is not a WSL host')
    }
    return found
  }
  return {
    resolve: async (environmentId) => await resolveEnvironment(userDataPath, environmentId),
    connect: async (environment: KnownRuntimeEnvironment) => {
      const target: WslTavrodHostTarget = {
        kind: 'wsl',
        id: environment.id,
        distro: (await record(environment.id)).distro,
        label: environment.name
      }
      return { target, connection: createWslTavrodHostTransport({ target }) }
    },
    readReadiness: async (access) => {
      try {
        return await readActiveManagedTavrodReadiness(access)
      } finally {
        access.connection.dispose()
      }
    },
    ports: async (environment) => {
      const found = await findWslHostDeployment(userDataPath, environment.id)
      return found ? { localPort: found.localPort, remotePort: found.remotePort } : null
    },
    refresh: async (environmentId, pairingCode) => {
      const { localPort, remotePort } = await record(environmentId)
      return (
        await refreshWslHostPairing(userDataPath, environmentId, {
          pairingCode,
          localPort,
          remotePort
        })
      ).environment
    },
    repaired: notifyManagedTavrodPairingRepaired,
    now: Date.now
  }
}

/** One gate per desktop, so the cap and a standing failure hold across every WSL connect. */
export function createWslTavrodPairingRecovery(
  userDataPath: string,
  deps: ManagedTavrodPairingRepairDeps<WslTavrodHostAccess> = liveWslTavrodPairingRepairDeps(
    userDataPath
  )
): Omit<WslTavrodPairingRecovery, 'environmentId'> {
  return { repairs: new ManagedTavrodPairingRepairs(deps), resolve: deps.resolve }
}
