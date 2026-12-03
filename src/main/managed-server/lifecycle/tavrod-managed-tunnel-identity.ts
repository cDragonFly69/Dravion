// Open forwards prove no identity; require an authenticated status call from the pinned server.
import { parsePairingCode } from '../../../shared/remote-runtime/pairing/pairing'
import {
  pairedRuntimeConnectionFromOffer,
  type PairedRuntimeConnection
} from '../../../shared/remote-runtime/pairing/paired-runtime-connection'
import { TAVROD_MANAGED_REMOTE_PORT } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import {
  isRecoverableRemoteRuntimeConnectionError,
  toRemoteRuntimeClientErrorLike
} from '../../../shared/remote-runtime/remote-runtime-client-error-classification'
import { RemoteRuntimeClientError } from '../../../shared/remote-runtime/remote-runtime-client-error'
import {
  getPreferredPairedRuntimeConnection,
  type KnownRuntimeEnvironment
} from '../../../shared/remote-runtime/host-catalog/runtime-environments'
import { verifyRuntimePairingIdentity } from '../../runtime/hosts/identity/runtime-environment-identity-verification'
import type { ServeReadiness } from '../../server/serve-readiness'
import { tavrodBoundPort } from './tavrod-managed-bound-port'
import { tunneledTavrodPairingCode } from './tavrod-tunneled-pairing'
import { TavrodManagedPairingRepairFailedError } from './tavrod-managed-pairing-repair-failure'
import { quotePosixShellUnlessPlain } from '../../../shared/shell/launch/shell-argument-quoting'
import { RUNTIME_SERVER_REPLACED_STATUS_CODE } from '../../../shared/remote-runtime/host-status/runtime-host-status'

/** Unreachable proves no identity; unpaired is a refusal sealed by the pinned server key. */
export type TavrodTunnelIdentity =
  | { verdict: 'verified' }
  | { verdict: 'foreign' | 'unreachable' | 'unpaired'; detail: string }

export const TAVROD_IDENTITY_MISMATCH_CODE = 'tavrod_identity_mismatch'

/** `foreign-port`: another process answered; `replaced-server`: the host's own slot serves another key. */
export type TavrodIdentityMismatchKind = 'foreign-port' | 'replaced-server'

export class TavrodManagedIdentityError extends Error {
  readonly code = TAVROD_IDENTITY_MISMATCH_CODE
  private constructor(
    readonly kind: TavrodIdentityMismatchKind,
    explanation: string,
    detail: string
  ) {
    super(`${TAVROD_IDENTITY_MISMATCH_CODE}: ${explanation}: ${detail}`)
    this.name = 'TavrodManagedIdentityError'
  }

  static foreignPort(remotePort: number, detail: string): TavrodManagedIdentityError {
    return new TavrodManagedIdentityError(
      'foreign-port',
      `the server on remote port ${remotePort} is not this host’s Tavro server ` +
        '(another Tavro may be using that port)',
      detail
    )
  }

  /** SSH access alone can't re-pin a different server key, so only the user can re-pair. */
  static replacedServer(
    environment: { id: string; name: string },
    detail: string
  ): TavrodManagedIdentityError {
    const environmentName = environment.name
    // Why the id: a name is free text, so pasting it into a shell could expand or pick another server.
    const selector = quotePosixShellUnlessPlain(environment.id)
    return new TavrodManagedIdentityError(
      'replaced-server',
      `${environmentName} is not the Tavro server this desktop paired with (Tavro now connects ` +
        'to the host as a different SSH user, or the server was reinstalled), so reconnecting ' +
        `won’t restore access. To pair with the host’s current server, open the ⋯ menu on ` +
        `${environmentName} in Settings › Remote Tavro Servers and choose Forget… (or run ` +
        `\`tavro environment forget --environment ${selector} --yes\`), then click ` +
        'Connect on the SSH host',
      detail
    )
  }
}

/** Status code of a refusal automatic retries can't clear (the pairing must change); null otherwise. */
export function managedTavrodRefusalNeedingUserCode(error: unknown): string | null {
  if (error instanceof TavrodManagedIdentityError && error.kind === 'replaced-server') {
    return RUNTIME_SERVER_REPLACED_STATUS_CODE
  }
  return error instanceof TavrodManagedPairingRepairFailedError ? 'unauthorized' : null
}

export const TAVROD_PAIRING_REJECTED_CODE = 'tavrod_pairing_rejected'

export class TavrodManagedPairingRejectedError extends Error {
  readonly code = TAVROD_PAIRING_REJECTED_CODE
  constructor(detail: string) {
    super(
      `${TAVROD_PAIRING_REJECTED_CODE}: this host’s Tavro server no longer accepts ` +
        `this desktop's pairing (its saved devices were reset, or this desktop was removed ` +
        `there), so reconnecting alone won't restore access: ${detail}`
    )
    this.name = 'TavrodManagedPairingRejectedError'
  }
}

export function tavrodIdentityRefusal(
  remotePort: number,
  identity: Exclude<TavrodTunnelIdentity, { verdict: 'verified' }>
): Error {
  return identity.verdict === 'unpaired'
    ? new TavrodManagedPairingRejectedError(identity.detail)
    : TavrodManagedIdentityError.foreignPort(remotePort, identity.detail)
}

// Key rejection closes the socket instead of returning a status reply.
const FOREIGN_CLOSE_CODES = new Set([4001, 4003])

export function classifyTavrodTunnelIdentityFailure(error: unknown): TavrodTunnelIdentity {
  const detail = error instanceof Error ? error.message : String(error)
  // Only sealed access-grant refusals prove the pinned server answered.
  if (
    error instanceof RemoteRuntimeClientError &&
    error.code === 'unauthorized' &&
    error.pairingStage === 'access-grant'
  ) {
    return { verdict: 'unpaired', detail }
  }
  if (error instanceof RemoteRuntimeClientError && FOREIGN_CLOSE_CODES.has(error.closeCode ?? 0)) {
    return { verdict: 'foreign', detail }
  }
  return isRecoverableRemoteRuntimeConnectionError(toRemoteRuntimeClientErrorLike(error))
    ? { verdict: 'unreachable', detail }
    : { verdict: 'foreign', detail }
}

export async function verifyTavrodPairingIdentity(
  connection: PairedRuntimeConnection,
  expected: Pick<KnownRuntimeEnvironment, 'runtimeId' | 'pairedDeviceId'>
): Promise<TavrodTunnelIdentity> {
  try {
    await verifyRuntimePairingIdentity(connection, expected)
    return { verdict: 'verified' }
  } catch (error) {
    return classifyTavrodTunnelIdentityFailure(error)
  }
}

export function verifyManagedTavrodTunnelIdentity(
  environment: KnownRuntimeEnvironment
): Promise<TavrodTunnelIdentity> {
  if (!environment.tavrodDeployment) {
    return Promise.resolve({ verdict: 'verified' })
  }
  // Runtime/device IDs can change or become stale; pinned-key handshake and token acceptance prove identity.
  return verifyTavrodPairingIdentity(getPreferredPairedRuntimeConnection(environment), {
    runtimeId: null
  })
}

/** Fresh deploys have no saved pairing; reread readiness after foreign answers to follow port changes. */
export function deployedTavrodTunnelChecks(
  initial: ServeReadiness,
  rereadReadiness: () => Promise<ServeReadiness>
) {
  let readiness = initial
  return {
    readiness: () => readiness,
    remotePort: tavrodBoundPort(initial) ?? TAVROD_MANAGED_REMOTE_PORT,
    rereadRemotePort: async () => {
      readiness = await rereadReadiness()
      return tavrodBoundPort(readiness) ?? TAVROD_MANAGED_REMOTE_PORT
    },
    verify: async (localPort: number): Promise<TavrodTunnelIdentity> => {
      const pairing = parsePairingCode(tunneledTavrodPairingCode(readiness, localPort))
      return pairing
        ? verifyTavrodPairingIdentity(pairedRuntimeConnectionFromOffer(pairing), {
            runtimeId: readiness.runtimeId || null
          })
        : { verdict: 'foreign', detail: 'This host’s Tavro server published an invalid pairing.' }
    }
  }
}
