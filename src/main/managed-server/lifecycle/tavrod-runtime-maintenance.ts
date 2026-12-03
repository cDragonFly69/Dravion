import { getAppEnvironment } from '../../../shared/app-lifecycle/app-environment'
import { redactRuntimeEnvironment } from '../../../shared/remote-runtime/host-catalog/runtime-environments'
import type {
  TavrodManagedDeployResult,
  TavrodManagedPastLiveTerminals
} from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'

import { materializeTavrodArtifact } from '../../tavrod/artifact-slots/tavrod-artifact-materializer'
import { wakeAlreadyActiveTavrod } from './tavrod-already-active-wake'
import {
  clearManagedTavrodUpdateDeferral,
  recordManagedTavrodUpdateDeferral
} from './tavrod-managed-update-deferrals'

import {
  isForceableTavrodDeferral,
  managedTavrodSlot,
  probeManagedTavrodReadiness,
  resolveLinkedTavrodContext
} from './tavrod-managed-runtime-context'

import type { requireManagedTavrodEnvironment } from './tavrod-managed-runtime-context'

import type { TavrodRemoteContext } from '../install/tavrod-remote-context'
import { deployTavrod } from '../install/tavrod-remote-deploy'
import type { TavrodDeployOptions } from '../install/tavrod-remote-deploy'
import type { TavrodUpdateForce } from '../activation/tavrod-update-plan'
import { TAVROD_ACTIVATION_POLICY_REFUSED_CODE } from '../activation/tavrod-installed-activation'
import {
  pruneManagedTavrodVersions,
  pruneSupersededTavrodCandidates
} from './tavrod-managed-version-gc'

import { clearTavrodUpdateFailedThisLaunch } from './tavrod-managed-update-failure-memory'
import {
  admitConfirmedIncumbent,
  admitTavrodRecordForIntent,
  managedTavrodUpdateForce
} from './tavrod-managed-update-decision'
import { collectManagedTerminalCensus } from './tavrod-terminal-census-client'
import { updateTerminalCounts } from '../activation/tavrod-fenced-stop'
import { refreshMaintainedTavrodPairing } from './tavrod-maintenance-pairing-refresh'
import type { LifecycleArgs } from './tavrod-managed-lifecycle'
import { withManagedTavrodLifecycle, followLaunchedServerPort } from './tavrod-managed-lifecycle'

export async function updateManagedTavrodEnvironment(
  userDataPath: string,
  args: LifecycleArgs & {
    force?: boolean
    pastLiveTerminals?: TavrodManagedPastLiveTerminals
    endInProcessTerminals?: boolean
  }
): Promise<TavrodManagedDeployResult> {
  const { pastLiveTerminals } = args
  // Update anyway keeps Update's version admission even if a caller also passed force.
  const intent = args.force && !pastLiveTerminals ? 'force' : 'update'
  return await withManagedTavrodLifecycle(userDataPath, args.selector, async (managed) => {
    const admitIntent = admitTavrodRecordForIntent(intent, getAppEnvironment().getVersion())
    // Checked under the host fence: another desktop may have activated a build since the confirm.
    const admitRecord: NonNullable<TavrodDeployOptions['admitRecord']> = pastLiveTerminals
      ? admitConfirmedIncumbent(admitIntent, pastLiveTerminals.incumbentVersion)
      : admitIntent
    // A confirmed uncounted census needs full force, which still requires proof no daemon is running.
    const force = managedTavrodUpdateForce(args)
    const result = await runManagedTavrodUpdate(
      userDataPath,
      managed,
      await resolveLinkedTavrodContext(managed.environment, managed.deployment, args.signal),
      { signal: args.signal, force, admitRecord }
    )
    // A completed manual update clears automatic failure suppression; deferred attempts do not.
    if (result.outcome !== 'deferred') {
      clearTavrodUpdateFailedThisLaunch({ kind: 'ssh', id: managed.deployment.sshTargetId })
    }
    return result
  })
}

export async function runManagedTavrodUpdate(
  userDataPath: string,
  { environment, deployment }: Awaited<ReturnType<typeof requireManagedTavrodEnvironment>>,
  context: TavrodRemoteContext,
  args: {
    force?: TavrodUpdateForce
    signal?: AbortSignal
    localTavrodDir?: string
    admitRecord?: TavrodDeployOptions['admitRecord']
  }
): Promise<TavrodManagedDeployResult> {
  const { countFirst, ...recount } = updateTerminalCounts((options) =>
    collectManagedTerminalCensus(
      userDataPath,
      environment,
      context.activationRecord,
      undefined,
      options
    )
  )
  const census = await countFirst()
  const localTavrodDir =
    args.localTavrodDir ??
    (await materializeTavrodArtifact(context.serverTarget, { signal: args.signal }))
  const slot = managedTavrodSlot(context, deployment.remotePort, args.signal)
  const result = await deployTavrod({
    ...slot,
    localTavrodDir,
    target: context.serverTarget,
    census,
    ...recount,
    censusRecord: context.activationRecord,
    force: args.force,
    appVersion: getAppEnvironment().getVersion(),
    ...(args.admitRecord ? { admitRecord: args.admitRecord } : {})
  })
  if (result.outcome === 'installed-not-activated') {
    const deferral = {
      outcome: 'deferred' as const,
      candidateVersion: result.fullVersion,
      code: result.code,
      reason: result.reason,
      // Force may override policy deferrals, including a newer host build.
      forceable:
        isForceableTavrodDeferral(result) || result.code === TAVROD_ACTIVATION_POLICY_REFUSED_CODE
    }
    // Policy refusal is final for this host, not a transient update to retry.
    if (result.code !== TAVROD_ACTIVATION_POLICY_REFUSED_CODE) {
      recordManagedTavrodUpdateDeferral(environment.id, deferral, context.activationRecord)
    }
    await pruneSupersededTavrodCandidates(slot, context.serverTarget, result.fullVersion)
    return deferral
  }
  clearManagedTavrodUpdateDeferral(environment.id)
  const alreadyActive = result.outcome === 'already-active'
  const managed = { environmentId: environment.id, hostLabel: context.target.label }
  const started = alreadyActive && (await wakeAlreadyActiveTavrod(slot, managed))
  const readiness = await probeManagedTavrodReadiness(
    context,
    localTavrodDir,
    result.fullVersion,
    args.signal
  )
  await pruneManagedTavrodVersions({
    slot,
    serverTarget: context.serverTarget,
    activeVersion: result.fullVersion,
    readiness
  })
  const updated = await refreshMaintainedTavrodPairing(userDataPath, environment.id, readiness)
  if (started || result.outcome !== 'already-active') {
    await followLaunchedServerPort(userDataPath, environment.id)
  }
  return {
    outcome: result.outcome === 'already-active' ? 'already-current' : 'updated',
    environment: redactRuntimeEnvironment(updated),
    activeVersion: result.fullVersion
  }
}
