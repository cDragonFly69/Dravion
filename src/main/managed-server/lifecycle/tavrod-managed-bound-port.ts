// Preferred ports may belong to other runtimes; tunnel to the active slot's published bound port.
import {
  getRuntimeSshAccess,
  type KnownRuntimeEnvironment
} from '../../../shared/remote-runtime/host-catalog/runtime-environments'
import type { SshTarget } from '../../../shared/remote-runtime/ssh/ssh-types'
import type { ServeReadiness } from '../../server/serve-readiness'
import { managedTavrodInstallDir } from './tavrod-managed-runtime-context'
import { resolveTavrodRemoteContext } from '../install/tavrod-remote-context'
import {
  parseTavrodReadinessWaitOutput,
  readTavrodReadinessNowCommand
} from '../install/tavrod-remote-readiness-wait'
import {
  execTavrodRemote,
  type TavrodRemoteExecTarget
} from '../install/tavrod-remote-runtime-control'
import type { TavrodHostTarget, TavrodHostTransport } from '../install/tavrod-host-transport'
import { parsePairingCode } from '../../../shared/remote-runtime/pairing/pairing'

export type TavrodTunnelPortInput = {
  environment: KnownRuntimeEnvironment
  target: SshTarget
  connection: TavrodHostTransport
}

export function tavrodBoundPort(readiness: Pick<ServeReadiness, 'boundEndpoint'>): number | null {
  if (!readiness.boundEndpoint) {
    return null
  }
  try {
    const port = Number(new URL(readiness.boundEndpoint).port)
    return Number.isInteger(port) && port > 0 && port <= 65_535 ? port : null
  } catch {
    return null
  }
}

async function readManagedTavrodSlotReadiness(
  target: TavrodRemoteExecTarget & { remoteInstallDir: string }
): Promise<ServeReadiness | null> {
  const parsed = parseTavrodReadinessWaitOutput(
    target.host,
    await execTavrodRemote(
      target,
      readTavrodReadinessNowCommand(target.host, target.remoteInstallDir)
    )
  )
  return parsed.state === 'ready' ? parsed.readiness : null
}

export async function readActiveManagedTavrodReadiness(input: {
  target: TavrodHostTarget
  connection: TavrodHostTransport
}): Promise<ServeReadiness | null> {
  const context = await resolveTavrodRemoteContext(input.target, input.connection)
  const active = context.activationRecord.active
  if (!active) {
    return null
  }
  return readManagedTavrodSlotReadiness({
    conn: context.connection,
    host: context.host,
    remoteHome: context.remoteHome,
    remoteInstallDir: managedTavrodInstallDir(context, active)
  })
}

async function readActiveSlotBoundPort(input: TavrodTunnelPortInput): Promise<number | null> {
  if (!input.environment.tavrodDeployment) {
    return null
  }
  const readiness = await readActiveManagedTavrodReadiness(input)
  return readiness ? tavrodBoundPort(readiness) : null
}

export async function resolveManagedTavrodTunnelPort(input: TavrodTunnelPortInput): Promise<number> {
  const access = getRuntimeSshAccess(input.environment)
  if (!access) {
    throw new Error('Managed tavrod environment is missing its SSH tunnel dependency.')
  }
  try {
    return (await readActiveSlotBoundPort(input)) ?? access.remotePort
  } catch (error) {
    // Post-forward identity validation still detects a wrong server when falling back.
    console.warn(
      '[ssh] Could not read the managed Tavro server port; trying the preferred one:',
      error
    )
    return access.remotePort
  }
}

/** Missing or unreadable published ports never justify moving an existing tunnel. */
export async function readManagedTavrodPublishedPort(
  input: TavrodTunnelPortInput
): Promise<number | null> {
  try {
    return await readActiveSlotBoundPort(input)
  } catch {
    return null
  }
}

/** The server key the active slot offers to new pairings; null when unpublished or unreadable. */
export async function readManagedTavrodPublishedKey(
  input: TavrodTunnelPortInput
): Promise<string | null> {
  if (!input.environment.tavrodDeployment) {
    return null
  }
  try {
    const readiness = await readActiveManagedTavrodReadiness(input)
    return readiness?.pairing.available
      ? (parsePairingCode(readiness.pairing.url)?.publicKeyB64 ?? null)
      : null
  } catch {
    return null
  }
}
