import type { WslHostDeferredUpdate } from '../../../shared/remote-runtime/wsl-hosts/wsl-host-types'
import type { PairingOffer } from '../../../shared/remote-runtime/pairing/mobile-relay-pairing-offer'
import type { TavrodTunnelIdentity } from '../../managed-server/lifecycle/tavrod-managed-tunnel-identity'
import type { ServeReadiness } from '../../server/serve-readiness'
import type { TavrodHostTransport } from '../../managed-server/install/tavrod-host-transport'
import type { StartedPortForward } from '../../ssh/port-forwarding/ssh-port-forward-provider'
import type { WslDistroHolder } from '../discovery/wsl-distro-holder-types'
import type { WslTavrodConnectionStatus } from './wsl-tavrod-connection-status'
import type { WslTavrodDeployOptions, WslTavrodLaunch } from './wsl-tavrod-launch-contract'
import type { WslTavrodHostTarget } from './wsl-tavrod-host-target'
import type { WslTavrodPairingRecovery } from './wsl-tavrod-pairing-identity'
import type { WslTavrodStdioBridgeOptions } from './wsl-tavrod-stdio-bridge'

/** One open bridge to a distro's tavrod, as the connection manager publishes it. */
export type WslTavrodConnection = {
  distro: string
  environmentId: string
  /** The loopback port on this machine the pairing offer points at. */
  localPort: number
  /** tavrod's port inside the distro. */
  remotePort: number
  fullVersion: string
  /** tavrod's pid inside the distro, from its pid file; null when unreadable. */
  pid: number | null
  /** tavrod's pairing code, with its endpoint rewritten to `ws://127.0.0.1:<localPort>`. */
  pairingOffer: string
  /** An app update the incumbent `fullVersion` is waiting to take (live terminals). */
  deferredUpdate: WslHostDeferredUpdate | null
  close(): Promise<void>
}

export type WslTavrodConnectionDependencies = {
  holder?: WslDistroHolder
  getPairingOffer?: (environmentId: string) => PairingOffer | null | Promise<PairingOffer | null>
  /** The bridge port the host's record saved: rebinding it keeps the pairing across app restarts. */
  recordedLocalPort?: (environmentId: string) => number | null | Promise<number | null>
  deployAndLaunch?: (distro: string, options: WslTavrodDeployOptions) => Promise<WslTavrodLaunch>
  createTransport?: (target: WslTavrodHostTarget) => TavrodHostTransport
  listen?: (
    transport: TavrodHostTransport,
    options: WslTavrodStdioBridgeOptions
  ) => Promise<StartedPortForward>
  verifyIdentity?: (pairingOffer: string, readiness: ServeReadiness) => Promise<TavrodTunnelIdentity>
  /** Re-pairs a refused enrolled token; without it a refusal fails the connect. */
  pairingRecovery?: Omit<WslTavrodPairingRecovery, 'environmentId'>
  /** A connection (re)opened, its offer changed, or its status moved; null once it closed. */
  onChange?: (
    distro: string,
    connection: WslTavrodConnection | null,
    status: WslTavrodConnectionStatus
  ) => void
}
