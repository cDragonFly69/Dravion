// Target claims preserve environment identity so interrupted deploys resume the same registration.
import { getAppEnvironment } from '../../../shared/app-lifecycle/app-environment'
import { randomUUID } from 'node:crypto'
import { assertRuntimeEnvironmentNotReconciling } from '../../../shared/remote-runtime/host-catalog/runtime-environment-reconciliation-record'
import { listEnvironments } from '../../../shared/remote-runtime/host-store/runtime-environment-store'
import { addManagedTavrodEnvironment } from '../../../shared/remote-runtime/host-store/runtime-environment-managed-tavrod-store'
import {
  getTavrodSshDeployment,
  redactRuntimeEnvironment
} from '../../../shared/remote-runtime/host-catalog/runtime-environments'
import {
  TAVROD_MANAGED_REMOTE_PORT,
  type TavrodManagedDeferral,
  type TavrodManagedDeployResult
} from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import { getManagedTavrodFenceEnvironmentId } from '../../../shared/remote-runtime/ssh/managed-tavrod-ssh-owner'
import { runTargetLifecycle } from '../../ipc/ssh/ssh-target-lifecycle-queue'
import { materializeTavrodArtifact } from '../../tavrod/artifact-slots/tavrod-artifact-materializer'
import {
  closeTavrodManagedTunnel,
  ensureTavrodManagedTunnel,
  startTavrodManagedTunnel
} from './tavrod-managed-tunnel'
import { recoverInterruptedTavrodActivation } from '../activation/tavrod-activation-recovery'
import { wakeAlreadyActiveTavrod } from './tavrod-already-active-wake'
import { readTavrodActivationRecord } from '../activation/tavrod-activation-record-store'
import { resolveTavrodRemoteContext, type TavrodRemoteContext } from '../install/tavrod-remote-context'
import { deployTavrod } from '../install/tavrod-remote-deploy'
import {
  adoptRunningTavrodVersion,
  type TavrodRunningAdoption
} from '../activation/tavrod-running-version-adoption'
import { readLocalFullVersion } from '../install/remote-versioned-install'

import { TAVROD_ACTIVATION_POLICY_REFUSED_CODE } from '../activation/tavrod-installed-activation'
import { pruneManagedTavrodVersions } from './tavrod-managed-version-gc'
import { tunneledTavrodPairingCode } from './tavrod-tunneled-pairing'
import { resolveTavrodMigrationFence } from '../../ssh/migration-source/tavrod-migration-source-fence'
import type { SshTarget } from '../../../shared/remote-runtime/ssh/ssh-types'
import { findCollidingEnvironmentName } from '../../../shared/remote-runtime/host-catalog/runtime-environment-name-collision'
import { deployedTavrodTunnelChecks } from './tavrod-managed-tunnel-identity'
import {
  isForceableTavrodDeferral,
  managedTavrodDeployPolicy,
  managedTavrodSlot,
  probeManagedTavrodReadiness,
  requireManagedTavrodInfrastructure
} from './tavrod-managed-runtime-context'

export async function createManagedTavrodEnvironment(
  userDataPath: string,
  args: {
    name: string
    sshTargetId: string
    force?: boolean
    signal?: AbortSignal
    migration?: boolean
  }
): Promise<TavrodManagedDeployResult> {
  return runTargetLifecycle(args.sshTargetId, async () => {
    const { connectionManager, targetStore, claims } = requireManagedTavrodInfrastructure()
    const environmentId =
      getManagedTavrodFenceEnvironmentId(targetStore.getTarget(args.sshTargetId)) ?? randomUUID()
    // Duplicate/name checks before an add: a crash-zeroed list (#18766) must read as empty here.
    const environments = await listEnvironments(userDataPath, { recoverBlankStore: true })
    const registered = environments.find((entry) => entry.id === environmentId)
    if (registered) {
      assertRuntimeEnvironmentNotReconciling(registered)
      if (getTavrodSshDeployment(registered)?.sshTargetId !== args.sshTargetId) {
        throw new Error('The SSH target is owned by a server that is not deployed on it.')
      }
    }
    const namesake = findCollidingEnvironmentName(
      environments.filter((entry) => entry.id !== environmentId),
      args.name
    )
    if (namesake) {
      throw new Error(`A server named "${namesake.name}" already exists.`)
    }
    const current = targetStore.getTarget(args.sshTargetId)
    if (args.migration) {
      assertMigrationFence(userDataPath, current, environmentId, args.name)
    }
    const claimed = claims.claim(args.sshTargetId, environmentId, {
      ...(args.migration ? {} : { deployName: args.name }),
      ownerRecorded:
        Boolean(args.migration) || Boolean(current?.tavrodProvisioning) || Boolean(registered)
    })
    await claims.flush(args.signal)
    const targetGeneration = claimed.generation
    if (targetGeneration === undefined) {
      throw new Error(
        'The SSH registration for this host’s Tavro server has no durable generation.'
      )
    }
    if (registered && getTavrodSshDeployment(registered)?.sshTargetGeneration !== targetGeneration) {
      throw new Error('The saved Tavro server for this host has a stale SSH target generation.')
    }
    let environmentRegistered = false
    try {
      const connection = await connectionManager.connect(claimed)
      let context = await resolveTavrodRemoteContext(claimed, connection, args.signal)
      const slot = managedTavrodSlot(context, TAVROD_MANAGED_REMOTE_PORT, args.signal)
      const recovery = await recoverInterruptedTavrodActivation(slot)
      if (recovery.outcome === 'pending' || recovery.outcome === 'refused') {
        throw new Error(recovery.reason)
      }
      if (recovery.outcome === 'recovered') {
        context = { ...context, activationRecord: await readTavrodActivationRecord(slot) }
      }
      if (registered) {
        environmentRegistered = true
        const current = await ensureTavrodManagedTunnel(userDataPath, registered.id)
        const activeVersion = context.activationRecord.active
        if (!activeVersion) {
          throw new Error('This host’s Tavro server has no active runtime version.')
        }
        return {
          outcome: 'already-current',
          environment: redactRuntimeEnvironment(current),
          activeVersion
        }
      }
      const localTavrodDir = await materializeTavrodArtifact(context.serverTarget, {
        signal: args.signal
      })
      // Adopt before upload: only the paired incumbent can count terminals; redeploy would defer.
      const localVersion = readLocalFullVersion(localTavrodDir)
      const adopted = args.force
        ? null
        : await adoptRunningTavrodVersion(slot, context.activationRecord, localVersion)
      const { active } = context.activationRecord
      if (!adopted && !args.force && active && active !== localVersion) {
        // Wake may observe a peer's changed record; census admission must use that same record.
        context = { ...context, activationRecord: await readTavrodActivationRecord(slot) }
      }
      const serving: DeployedTavrod | TavrodManagedDeferral =
        adopted ??
        (await deployOwnTavrod(context, { ...slot, conn: connection }, localTavrodDir, args))
      if ('outcome' in serving) {
        return serving
      }
      // Read the bound port: the preferred port may belong to another host process.
      const tunnel = deployedTavrodTunnelChecks(serving.readiness, serving.reprobe)
      const localPort = await startTavrodManagedTunnel(
        environmentId,
        claimed,
        connection,
        tunnel.remotePort,
        { ...tunnel, preferredPort: TAVROD_MANAGED_REMOTE_PORT }
      )
      const environment = await addManagedTavrodEnvironment(userDataPath, {
        id: environmentId,
        name: args.name,
        pairingCode: tunneledTavrodPairingCode(tunnel.readiness(), localPort),
        tavrodDeployment: {
          sshTargetId: claimed.id,
          sshTargetGeneration: targetGeneration,
          localPort,
          remotePort: TAVROD_MANAGED_REMOTE_PORT
        }
      })
      environmentRegistered = true
      return {
        outcome: serving.created ? 'created' : 'already-current',
        environment: redactRuntimeEnvironment(environment),
        activeVersion: serving.version
      }
    } finally {
      if (!environmentRegistered) {
        await closeTavrodManagedTunnel(environmentId).catch(() => undefined)
      }
    }
  })
}

type DeployedTavrod = TavrodRunningAdoption & { created?: true }

async function deployOwnTavrod(
  context: TavrodRemoteContext<SshTarget>,
  slot: ReturnType<typeof managedTavrodSlot>,
  localTavrodDir: string,
  args: { force?: boolean; signal?: AbortSignal }
): Promise<DeployedTavrod | TavrodManagedDeferral> {
  const appVersion = getAppEnvironment().getVersion()
  const deployResult = await deployTavrod({
    ...slot,
    localTavrodDir,
    target: context.serverTarget,
    ...managedTavrodDeployPolicy(context, appVersion, args.force ? 'force' : 'connect'),
    force: args.force,
    appVersion
  })
  if (deployResult.outcome === 'installed-not-activated') {
    return {
      outcome: 'deferred',
      candidateVersion: deployResult.fullVersion,
      code: deployResult.code,
      reason: deployResult.reason,
      forceable:
        isForceableTavrodDeferral(deployResult) ||
        deployResult.code === TAVROD_ACTIVATION_POLICY_REFUSED_CODE
    }
  }
  if (deployResult.outcome === 'already-active') {
    await wakeAlreadyActiveTavrod(slot)
  }
  const reprobe = () =>
    probeManagedTavrodReadiness(context, localTavrodDir, deployResult.fullVersion, args.signal)
  const readiness = await reprobe()
  await pruneManagedTavrodVersions({
    slot,
    serverTarget: context.serverTarget,
    activeVersion: deployResult.fullVersion,
    readiness
  })
  return {
    version: deployResult.fullVersion,
    readiness,
    reprobe,
    ...(deployResult.outcome === 'already-active' ? {} : { created: true as const })
  }
}

function assertMigrationFence(
  userDataPath: string,
  target: SshTarget | undefined,
  environmentId: string,
  name: string
): void {
  const fence = target ? resolveTavrodMigrationFence(userDataPath, target) : null
  if (
    fence?.state !== 'fenced' ||
    fence.cutover.destinationEnvironmentId !== environmentId ||
    fence.cutover.destinationName !== name
  ) {
    throw new Error('tavrod_migration_fence_required')
  }
}
