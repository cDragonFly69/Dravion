import { pairedRuntimeConnectionFromOffer } from '../../../shared/remote-runtime/pairing/paired-runtime-connection'
import { parsePairingCode } from '../../../shared/remote-runtime/pairing/pairing'
import type { PairingOffer } from '../../../shared/remote-runtime/pairing/mobile-relay-pairing-offer'
import type { ServeReadiness } from '../../server/serve-readiness'
import {
  tavrodIdentityRefusal,
  verifyTavrodPairingIdentity,
  type TavrodTunnelIdentity
} from '../../managed-server/lifecycle/tavrod-managed-tunnel-identity'
import { tunneledTavrodPairingCode } from '../../managed-server/lifecycle/tavrod-tunneled-pairing'
import { getPreferredPairingOffer } from '../../../shared/remote-runtime/host-catalog/runtime-environments'
import {
  buildWithPairingRepair,
  type ManagedTavrodPairingRecovery
} from '../../managed-server/lifecycle/tavrod-managed-tunnel-pairing-recovery'
import type { WslTavrodLaunch } from './wsl-tavrod-launch-contract'

/** The managed repair gate a refused enrolled token goes through, for one WSL host. */
export type WslTavrodPairingRecovery = Omit<ManagedTavrodPairingRecovery, 'ensure'> & {
  environmentId: string
}

/** Reconnect with enrolled token/pinned host key. Repair refusal once through the gate and verify the replacement; startup offers are for enrollment only. */
export async function resolveWslTavrodPairing(
  launch: Extract<WslTavrodLaunch, { outcome: 'ready' }>,
  localPort: number,
  paired: PairingOffer | null,
  verifyIdentity = verifyWslTavrodIdentity,
  recovery?: WslTavrodPairingRecovery
): Promise<string> {
  const verified = (offer: PairingOffer | null) =>
    verifyWslTavrodPairing(launch, localPort, offer, verifyIdentity)
  // First-time pairing has no enrolled token to repair.
  if (!recovery || !paired) {
    return verified(paired)
  }
  let pairingOffer = ''
  await buildWithPairingRepair(
    {
      ...recovery,
      ensure: async (environment) => {
        pairingOffer = await verified(getPreferredPairingOffer(environment))
      }
    },
    recovery.environmentId,
    async () => {
      pairingOffer = await verified(paired)
    }
  )
  return pairingOffer
}

async function verifyWslTavrodPairing(
  launch: Extract<WslTavrodLaunch, { outcome: 'ready' }>,
  localPort: number,
  paired: PairingOffer | null,
  verifyIdentity: typeof verifyWslTavrodIdentity
): Promise<string> {
  const pairingOffer = tunneledTavrodPairingCode(launch.readiness, localPort, paired)
  const identity = await verifyIdentity(pairingOffer, launch.readiness)
  if (identity.verdict === 'foreign' || identity.verdict === 'unpaired') {
    throw tavrodIdentityRefusal(launch.port, identity)
  }
  if (identity.verdict === 'unreachable') {
    console.warn(
      `[wsl] Tavro server in ${launch.distro} did not answer its bridge: ${identity.detail}`
    )
  }
  return pairingOffer
}

/** Whether the server behind a WSL bridge is the tavrod that published `readiness`. */
export async function verifyWslTavrodIdentity(
  pairingOffer: string,
  readiness: ServeReadiness
): Promise<TavrodTunnelIdentity> {
  const offer = parsePairingCode(pairingOffer)
  return offer
    ? verifyTavrodPairingIdentity(pairedRuntimeConnectionFromOffer(offer), {
        runtimeId: readiness.runtimeId || null
      })
    : { verdict: 'foreign', detail: 'The Tavro server in WSL published an invalid pairing offer.' }
}
