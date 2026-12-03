import type { PairingOffer } from '../../../shared/remote-runtime/pairing/mobile-relay-pairing-offer'
import type {
  WslHostAddStage,
  WslHostDeferredUpdate,
  WslHostPastUncountedTerminals
} from '../../../shared/remote-runtime/wsl-hosts/wsl-host-types'
import type { ServeReadiness } from '../../server/serve-readiness'
import type { TavrodHostTransport } from '../../managed-server/install/tavrod-host-transport'
import type { InstallLockWait } from '../../managed-server/install/remote-install-lock'
import type { TavrodUpdateIntent } from '../../managed-server/lifecycle/tavrod-managed-update-decision'
import type { WslDistroHolder } from '../discovery/wsl-distro-holder-types'
import type { WslTavrodHostTarget } from './wsl-tavrod-host-target'
import type { readWslTavrodIncumbent } from './wsl-tavrod-incumbent'

export type WslTavrodLaunch =
  | {
      outcome: 'ready'
      distro: string
      /** The Lxss registration GUID for the deployment record's `distroId`; null if unreadable. */
      distroId: string | null
      /** The loopback port tavrod bound inside the distro (another one when the preferred was taken). */
      port: number
      fullVersion: string
      pid: number | null
      readiness: ServeReadiness
      holder: 'adopted' | 'spawned' | 'unverifiable'
      /** An tavrod the record did not name (e.g. left by a failed Remove), now recorded. */
      adoptedInstance?: { version: string; pid: number }
      /** Set when `fullVersion` is the incumbent because the update must wait. */
      deferredUpdate?: WslHostDeferredUpdate
    }
  | ({ outcome: 'deferred'; distro: string } & WslHostDeferredUpdate)

export type WslTavrodDeployOptions = {
  /** The WSL environment's id; keys host-scoped state (wake dedupe). Defaults per distro. */
  environmentId?: string
  label?: string
  /** Defaults to a connect. */
  intent?: TavrodUpdateIntent
  /** With intent `update`: force past an uncounted census, but only over this confirmed build. */
  pastUncountedTerminals?: WslHostPastUncountedTerminals
  signal?: AbortSignal
  /** Defaults to one created over `userData`; the app should pass its shared instance. */
  holder?: WslDistroHolder
  createTransport?: (target: WslTavrodHostTarget) => TavrodHostTransport & { dispose?(): void }
  readRegistryId?: (distro: string) => Promise<string | null>
  readIncumbent?: typeof readWslTavrodIncumbent
  /** This desktop's enrolled pairing, which the incumbent's terminal count authenticates with. */
  pairedOffer?: PairingOffer | null
  /** The tavrod template to deploy from; defaults to the packaged one (the C10 lane swaps it). */
  templateDir?: string
  /** A no-boot connect's running check (E9), re-read before any further wake. */
  requireRunning?: () => Promise<boolean>
  onInstallLockWait?: (wait: InstallLockWait | null) => void
  /** Each step of the launch as it starts, for an Add's progress. */
  onStage?: (stage: WslHostAddStage) => void
}
