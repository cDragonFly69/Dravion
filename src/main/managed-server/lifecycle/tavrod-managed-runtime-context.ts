import { resolveEnvironment } from '../../../shared/remote-runtime/host-store/runtime-environment-store'
import {
  isTavrodUncountedTerminalsDeferral,
  TAVROD_UPDATE_TERMINALS_RUNNING_CODE
} from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import {
  getTavrodSshDeployment,
  type KnownRuntimeEnvironment,
  type TavrodSshDeploymentLink
} from '../../../shared/remote-runtime/host-catalog/runtime-environments'
import { getManagedTavrodFenceEnvironmentId } from '../../../shared/remote-runtime/ssh/managed-tavrod-ssh-owner'
import type { ServeReadiness } from '../../server/serve-readiness'
import { computeLocalTavrodBuildHash } from '../install/tavrod-local-build-hash'

import type { TavrodHostTarget } from '../install/tavrod-host-transport'
import type { TavrodActivationRecord } from '../activation/tavrod-activation-record'
import {
  admitConfirmedIncumbent,
  admitTavrodRecordForIntent,
  type TavrodUpdateIntent
} from './tavrod-managed-update-decision'
import {
  type TavrodTerminalCensus,
  UNVERIFIABLE_TAVROD_TERMINAL_CENSUS
} from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-terminal-census'
import { probeActiveTavrodReadiness } from '../activation/tavrod-active-readiness'
import { resolveTavrodRemoteContext, type TavrodRemoteContext } from '../install/tavrod-remote-context'
import { TAVROD_INSTALL_MODEL } from '../install/remote-install-model'
import { computeRemoteInstallDir } from '../install/remote-versioned-install'
import {
  getSshConnectionManager,
  getSshTargetRegistryStore
} from '../../ssh/targets/ssh-target-registry'

const TAVROD_BIND_HOST = '127.0.0.1'

// Pinned slots must fail on absent markers rather than silently use host Node.
const MANAGED_TAVROD_LEGACY_NODE_PATH = ''

export function requireManagedTavrodInfrastructure() {
  const targetStore = requireManagedTavrodTargetStore()
  const connectionManager = getSshConnectionManager()
  if (!connectionManager) {
    throw new Error('SSH is unavailable on this client; this host’s Tavro server is unverifiable.')
  }
  return { connectionManager, targetStore, claims: targetStore.getTavrodRuntimeClaims() }
}

export function requireManagedTavrodTargetStore() {
  const targetStore = getSshTargetRegistryStore()
  if (!targetStore) {
    throw new Error('SSH target state is unavailable; this host’s Tavro server is unverifiable.')
  }
  return targetStore
}

export async function requireManagedTavrodEnvironment(
  userDataPath: string,
  selector: string
): Promise<{ environment: KnownRuntimeEnvironment; deployment: TavrodSshDeploymentLink }> {
  const environment = await resolveEnvironment(userDataPath, selector)
  const deployment = getTavrodSshDeployment(environment)
  if (!deployment || environment.connectionDependency !== 'ssh-tunnel') {
    throw new Error('This server is not managed through an tavrod SSH deployment.')
  }
  return { environment, deployment }
}

export async function resolveLinkedTavrodContext(
  environment: KnownRuntimeEnvironment,
  deployment: TavrodSshDeploymentLink,
  signal?: AbortSignal
): Promise<TavrodRemoteContext> {
  const { connectionManager, targetStore } = requireManagedTavrodInfrastructure()
  const target = targetStore.getTarget(deployment.sshTargetId)
  if (
    !target ||
    target.generation !== deployment.sshTargetGeneration ||
    getManagedTavrodFenceEnvironmentId(target) !== environment.id
  ) {
    throw new Error('The SSH registration for this host’s Tavro server is no longer valid.')
  }
  const connection = await connectionManager.connect(target)
  return resolveTavrodRemoteContext(target, connection, signal)
}

export function managedTavrodSlot(
  context: TavrodRemoteContext<TavrodHostTarget>,
  port: number,
  signal?: AbortSignal
) {
  return {
    conn: context.connection,
    host: context.host,
    remoteHome: context.remoteHome,
    nodePath: MANAGED_TAVROD_LEGACY_NODE_PATH,
    userDataDir: context.userDataDir,
    bindHost: TAVROD_BIND_HOST,
    port,
    signal
  }
}

export function managedTavrodInstallDir(
  context: TavrodRemoteContext<TavrodHostTarget>,
  version: string
): string {
  return computeRemoteInstallDir(
    TAVROD_INSTALL_MODEL,
    context.remoteHome,
    version,
    context.host.pathFlavor
  )
}

/** Accept readiness only from the build this client holds. */
export function probeManagedTavrodReadiness(
  context: TavrodRemoteContext<TavrodHostTarget>,
  localTavrodDir: string,
  fullVersion: string,
  signal?: AbortSignal
): Promise<ServeReadiness> {
  return probeActiveTavrodReadiness(
    {
      conn: context.connection,
      host: context.host,
      remoteInstallDir: managedTavrodInstallDir(context, fullVersion),
      signal
    },
    { buildHash: computeLocalTavrodBuildHash(localTavrodDir), fullVersion }
  )
}

export function managedTavrodDeployPolicy(
  context: Pick<TavrodRemoteContext<TavrodHostTarget>, 'activationRecord'>,
  appVersion: string,
  intent: TavrodUpdateIntent,
  /** Update anyway's confirmed incumbent: a build activated since then is refused. */
  confirmed?: { incumbentVersion: string | null }
): {
  census: TavrodTerminalCensus
  recountCensus: () => Promise<TavrodTerminalCensus>
  releaseIncumbentAdmission: () => Promise<void>
  censusRecord: TavrodActivationRecord
  admitRecord: (record: TavrodActivationRecord, candidateVersion: string) => string | null
} {
  // Only the active daemon can count sessions; guessing zero risks restarting live terminals.
  const census: TavrodTerminalCensus = context.activationRecord.active
    ? UNVERIFIABLE_TAVROD_TERMINAL_CENSUS
    : { liveSessions: 0, startedSinceActivation: 0, daemonProtocolVersion: null }
  return {
    census,
    recountCensus: async () => census,
    releaseIncumbentAdmission: async () => {},
    censusRecord: context.activationRecord,
    // Only the fenced read can reject newer migrated state or rolled-back builds on this unlinked path.
    admitRecord: confirmed
      ? admitConfirmedIncumbent(
          admitTavrodRecordForIntent(intent, appVersion),
          confirmed.incumbentVersion
        )
      : admitTavrodRecordForIntent(intent, appVersion)
  }
}

// Force can override live terminal counts, and an answered uncounted census once the planner proves no daemon is running.
export function isForceableTavrodDeferral(deferral: { code: string; forceable?: true }): boolean {
  return (
    deferral.code === TAVROD_UPDATE_TERMINALS_RUNNING_CODE ||
    (deferral.forceable === true && isTavrodUncountedTerminalsDeferral(deferral.code))
  )
}
