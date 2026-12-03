/** E1: open a temporary bridge for incumbent census before activation. Unproven state is unverifiable, never zero; WSL has no standing deploy tunnel. */
import { pairedRuntimeConnectionFromOffer } from '../../../shared/remote-runtime/pairing/paired-runtime-connection'
import { parsePairingCode } from '../../../shared/remote-runtime/pairing/pairing'
import type { PairingOffer } from '../../../shared/remote-runtime/pairing/mobile-relay-pairing-offer'
import { TAVROD_MANAGED_REMOTE_PORT } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import {
  type TavrodTerminalCensus,
  UNVERIFIABLE_TAVROD_TERMINAL_CENSUS
} from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-terminal-census'
import type { ServeReadiness } from '../../server/serve-readiness'
import { probeActiveTavrodReadiness } from '../../managed-server/activation/tavrod-active-readiness'
import { tavrodBoundPort } from '../../managed-server/lifecycle/tavrod-managed-bound-port'
import { managedTavrodInstallDir } from '../../managed-server/lifecycle/tavrod-managed-runtime-context'
import { wakeStoppedManagedTavrod } from '../../managed-server/lifecycle/tavrod-managed-wake'
import type { TavrodRemoteContext } from '../../managed-server/install/tavrod-remote-context'
import type { TavrodSlotOptions } from '../../managed-server/activation/tavrod-recovery-slot'
import { readRemoteTavrodBuildHash } from '../../managed-server/install/tavrod-remote-build-hash'
import {
  requestTavrodTerminalCensus,
  type TavrodTerminalCensusRequestOptions
} from '../../managed-server/lifecycle/tavrod-terminal-census-client'
import { updateTerminalCounts } from '../../managed-server/activation/tavrod-fenced-stop'
import { tunneledTavrodPairingCode } from '../../managed-server/lifecycle/tavrod-tunneled-pairing'
import type { StartedPortForward } from '../../ssh/port-forwarding/ssh-port-forward-provider'
import type { TavrodHostTransport } from '../../managed-server/install/tavrod-host-transport'
import type { WslTavrodHostTarget } from './wsl-tavrod-host-target'
import { listenWslTavrodStdioBridge } from './wsl-tavrod-stdio-bridge'

export type WslTavrodIncumbent = {
  census: TavrodTerminalCensus
  /** The incumbent's proven readiness; null when it could not be started or proven. */
  readiness: ServeReadiness | null
  /** Recount without wake and close terminal admission before activation stops the incumbent; unreadable never means zero. */
  recount: () => Promise<TavrodTerminalCensus>
  /** Reopens the admission `recount` closed, when the incumbent keeps running. */
  releaseAdmission: () => Promise<void>
}

type IncumbentArgs = {
  context: TavrodRemoteContext<WslTavrodHostTarget>
  slot: TavrodSlotOptions
  /** This desktop's enrolled pairing; null before its first pairing. */
  paired?: PairingOffer | null
}

const UNREADABLE: WslTavrodIncumbent = {
  census: UNVERIFIABLE_TAVROD_TERMINAL_CENSUS,
  readiness: null,
  recount: async () => UNVERIFIABLE_TAVROD_TERMINAL_CENSUS,
  releaseAdmission: async () => {}
}

export type WslTavrodIncumbentDependencies = {
  wake: typeof wakeStoppedManagedTavrod
  probe: typeof probeActiveTavrodReadiness
  readBuildHash: typeof readRemoteTavrodBuildHash
  listen: (
    transport: TavrodHostTransport,
    remotePort: number,
    target: WslTavrodHostTarget
  ) => Promise<StartedPortForward>
  census: typeof requestTavrodTerminalCensus
}

const DEFAULT_DEPENDENCIES: WslTavrodIncumbentDependencies = {
  wake: wakeStoppedManagedTavrod,
  probe: probeActiveTavrodReadiness,
  readBuildHash: readRemoteTavrodBuildHash,
  listen: (transport, remotePort, target) =>
    listenWslTavrodStdioBridge(transport, {
      environmentId: target.id,
      distro: target.distro,
      remotePort,
      localPort: 0,
      label: `Tavro server in WSL: ${target.label} (update check)`
    }),
  census: requestTavrodTerminalCensus
}

/** Wake reboot/idle-stopped incumbent, census its daemon, then close the temporary bridge before returning. */
export async function readWslTavrodIncumbent(
  args: IncumbentArgs,
  dependencies: WslTavrodIncumbentDependencies = DEFAULT_DEPENDENCIES
): Promise<WslTavrodIncumbent> {
  const record = args.context.activationRecord
  const activatedAt = record.activatedAt ? Date.parse(record.activatedAt) : Number.NaN
  if (!record.active || !Number.isFinite(activatedAt) || activatedAt < 0) {
    return UNREADABLE
  }
  let readiness: ServeReadiness
  try {
    const wake = await dependencies.wake(args.slot)
    if (wake.outcome === 'started') {
      readiness = wake.readiness
    } else if (wake.outcome === 'serving') {
      const remoteInstallDir = managedTavrodInstallDir(args.context, record.active)
      readiness = await dependencies.probe(
        { ...args.slot, remoteInstallDir },
        {
          buildHash: await dependencies.readBuildHash(args.slot, remoteInstallDir),
          fullVersion: record.active
        }
      )
    } else {
      return UNREADABLE
    }
  } catch {
    return UNREADABLE
  }
  const counts = updateTerminalCounts((options) =>
    countIncumbentTerminals(args, readiness, activatedAt, dependencies, options)
  )
  return {
    census: await counts.countFirst(),
    readiness,
    recount: counts.recountCensus,
    releaseAdmission: counts.releaseIncumbentAdmission
  }
}

async function countIncumbentTerminals(
  args: IncumbentArgs,
  readiness: ServeReadiness,
  activatedAt: number,
  dependencies: WslTavrodIncumbentDependencies,
  options: TavrodTerminalCensusRequestOptions
): Promise<TavrodTerminalCensus> {
  let forward: StartedPortForward | null = null
  try {
    forward = await dependencies.listen(
      args.slot.conn,
      tavrodBoundPort(readiness) ?? TAVROD_MANAGED_REMOTE_PORT,
      args.context.target
    )
    // Use enrolled grants; startup offers would enroll a fresh device on every census.
    const offer = parsePairingCode(
      tunneledTavrodPairingCode(readiness, forward.entry.localPort, args.paired)
    )
    if (!offer) {
      return UNVERIFIABLE_TAVROD_TERMINAL_CENSUS
    }
    return await dependencies.census(
      pairedRuntimeConnectionFromOffer(offer),
      activatedAt,
      undefined,
      options
    )
  } catch {
    return UNVERIFIABLE_TAVROD_TERMINAL_CENSUS
  } finally {
    await forward?.close().catch(() => {})
  }
}
