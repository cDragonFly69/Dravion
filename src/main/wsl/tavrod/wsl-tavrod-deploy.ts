import type { WslHostDeferredUpdate } from '../../../shared/remote-runtime/wsl-hosts/wsl-host-types'
import type { WslTavrodLaunch, WslTavrodDeployOptions } from './wsl-tavrod-launch-contract'
/** D1/D2b/D8 reuse SSH installation, activation journals/fences and admission over wsl.exe. C5 pairs through the reported loopback port. */
import { getAppEnvironment } from '../../../shared/app-lifecycle/app-environment'

import { TAVROD_MANAGED_REMOTE_PORT } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import type { ServeReadiness } from '../../server/serve-readiness'

import { recoverInterruptedTavrodActivation } from '../../managed-server/activation/tavrod-activation-recovery'
import { readTavrodActivationRecord } from '../../managed-server/activation/tavrod-activation-record-store'
import { materializeTavrodArtifact } from '../../tavrod/artifact-slots/tavrod-artifact-materializer'
import type { TavrodHostTransport } from '../../managed-server/install/tavrod-host-transport'
import { TAVROD_ACTIVATION_POLICY_REFUSED_CODE } from '../../managed-server/activation/tavrod-installed-activation'
import { tavrodBoundPort } from '../../managed-server/lifecycle/tavrod-managed-bound-port'
import {
  isForceableTavrodDeferral,
  managedTavrodDeployPolicy,
  managedTavrodSlot
} from '../../managed-server/lifecycle/tavrod-managed-runtime-context'
import { isWaitingTavrodUpdateDeferral } from '../../managed-server/lifecycle/tavrod-managed-auto-update'
import { clearTavrodUpdateFailedThisLaunch } from '../../managed-server/lifecycle/tavrod-managed-update-failure-memory'
import type { TavrodUpdateIntent } from '../../managed-server/lifecycle/tavrod-managed-update-decision'
import type { TavrodActivationRecord } from '../../managed-server/activation/tavrod-activation-record'
import { errorMessage } from '../../../shared/errors/error-message'
import { pruneWslTavrodVersionsUntilClean } from './wsl-tavrod-version-gc-memo'
import { pruneSupersededTavrodCandidates } from '../../managed-server/lifecycle/tavrod-managed-version-gc'
import { wakeAlreadyActiveTavrod } from '../../managed-server/lifecycle/tavrod-already-active-wake'
import { TavrodActiveReadinessError } from '../../managed-server/activation/tavrod-active-readiness'
import { WslDistroNotRunningError } from './wsl-tavrod-connection-errors'
import {
  deployTavrod,
  type TavrodDeployOptions
} from '../../managed-server/install/tavrod-remote-deploy'
import { isWslMoveUnderwayOnHost } from '../../persistence/moving-wsl-projects/orchestration/wsl-move-running-moves'
import { readLocalFullVersion } from '../../managed-server/install/remote-versioned-install'
import { createWslDistroHolder } from '../discovery/wsl-distro-holder'

import { defaultWslTavrodEnvironmentId } from './wsl-tavrod-environment-id'
import { readWslDistroRegistryIdShared } from '../discovery/wsl-distro-registry-id'
import type { WslTavrodHostTarget } from './wsl-tavrod-host-target'
import { createWslTavrodHostTransport } from './wsl-tavrod-host-transport'
import { holdWslDistroWithContext } from './wsl-tavrod-held-context'
import { deployWslTavrodWithOneFence } from './wsl-tavrod-one-fence-deploy'
import { removeFailedFreshWslTavrodInstall } from './wsl-tavrod-failed-install-removal'
import {
  probeWslActiveTavrod,
  readWslTavrodPid,
  type WslTavrodLaunchMode
} from './wsl-tavrod-active-probe'
import { relaunchAsWslHost } from './wsl-tavrod-host-relaunch'
import { wslTavrodConnectStateHints } from './wsl-tavrod-connect-state-snapshot'
import { readWslTavrodIncumbent, type WslTavrodIncumbent } from './wsl-tavrod-incumbent'
import { adoptUnrecordedWslTavrod } from './wsl-tavrod-instance-adoption'
import {
  admitWslTavrodLaunch,
  readRestoredWslTavrodRecord,
  recordWslTavrodUpdateFailure,
  wslTavrodDeferralCode,
  wslTavrodDeferralFailure
} from './wsl-tavrod-update-admission'
import { withOwnBuildLaunchEnv } from './wsl-tavrod-own-build-launch-env'
import { WSL_NODE_RUNTIME_DOWNLOAD_BUDGET } from '../execution/wsl-node-runtime-download-budget'

/** Until the persisted deployment record (C7) assigns one, the environment is keyed per distro. */
export { defaultWslTavrodEnvironmentId }

export async function deployAndLaunchWslTavrod(
  distro: string,
  options: WslTavrodDeployOptions = {}
): Promise<WslTavrodLaunch> {
  const name = distro.trim()
  if (!name) {
    throw new Error('A WSL distro name is required')
  }
  const target: WslTavrodHostTarget = {
    kind: 'wsl',
    id: options.environmentId ?? defaultWslTavrodEnvironmentId(name),
    distro: name,
    label: options.label ?? name
  }
  const conn = options.createTransport?.(target) ?? createWslTavrodHostTransport({ target })
  try {
    return await launchOverTransport(name, target, conn, options)
  } finally {
    conn.dispose?.()
  }
}

async function launchOverTransport(
  name: string,
  target: WslTavrodHostTarget,
  transport: TavrodHostTransport,
  options: WslTavrodDeployOptions
): Promise<WslTavrodLaunch> {
  const { signal } = options
  let ownBuildVersion: string | null = null
  // Set by the serving probe; readyLaunch reads the pid itself for any other version.
  let probed: { fullVersion: string; pid: number | null } | null = null
  const conn = withOwnBuildLaunchEnv(transport, () => ownBuildVersion)
  // Acquire a holder before launch or WSL can idle-stop tavrod's distro.
  const holder = options.holder ?? createWslDistroHolder({ userDataPath: userDataPath() })
  // Read GUID alongside deploy; failure leaves the record without one.
  const distroId = (options.readRegistryId ?? readWslDistroRegistryIdShared)(name).catch(() => null)
  options.onStage?.('starting-distro')
  const first = await holdWslDistroWithContext(name, target, conn, holder, signal)
  const { held, connectState } = first
  let context = first.context
  const hints = wslTavrodConnectStateHints(connectState, context.activationRecord)
  const slot = managedTavrodSlot(context, TAVROD_MANAGED_REMOTE_PORT, signal)
  const recovery = await recoverInterruptedTavrodActivation(slot, connectState ?? undefined)
  if (recovery.outcome === 'pending' || recovery.outcome === 'refused') {
    throw new Error(recovery.reason)
  }
  if (recovery.outcome === 'recovered') {
    context = { ...context, activationRecord: await readTavrodActivationRecord(slot) }
  }
  // Adopt unrecorded tavrod before deploy/wake or its instance lock blocks launch.
  const adoption = await adoptUnrecordedWslTavrod(
    slot,
    context.activationRecord,
    undefined,
    hints.instanceLock(context.activationRecord)
  )
  if (adoption.outcome === 'adopted') {
    context = { ...context, activationRecord: adoption.record }
  }
  options.onStage?.('installing-server')
  const localTavrodDir = await materializeTavrodArtifact(context.serverTarget, {
    signal,
    trustVerificationRecord: true,
    ...(options.templateDir ? { templateDir: options.templateDir } : {})
  })
  const appVersion = getAppEnvironment().getVersion()
  const candidateVersion = readLocalFullVersion(localTavrodDir)
  ownBuildVersion = candidateVersion
  const failureHost = { kind: 'wsl', id: target.id } as const
  const intent = options.intent ?? 'connect'
  const admit = (record: TavrodActivationRecord, admitIntent: TavrodUpdateIntent) =>
    admitWslTavrodLaunch(
      {
        slot,
        record,
        candidateVersion,
        appVersion,
        host: failureHost,
        intent: admitIntent,
        moveRunning: isWslMoveUnderwayOnHost(userDataPath(), name)
      },
      name,
      readyLaunch
    )
  const admitted = await admit(context.activationRecord, intent)
  if ('outcome' in admitted) {
    return admitted
  }
  context = { ...context, activationRecord: admitted }
  const incumbentVersion = context.activationRecord.active
  // Only version changes need incumbent census; same-version connects deploy as no-ops.
  const incumbent: WslTavrodIncumbent | null =
    incumbentVersion && incumbentVersion !== candidateVersion
      ? await (options.readIncumbent ?? readWslTavrodIncumbent)({
          context,
          slot,
          paired: options.pairedOffer ?? null
        })
      : null
  const deployOnce = (extra: Partial<TavrodDeployOptions>) =>
    deployTavrod({
      ...slot,
      conn,
      localTavrodDir,
      target: context.serverTarget,
      ...managedTavrodDeployPolicy(context, appVersion, intent, options.pastUncountedTerminals),
      ...(incumbent
        ? {
            census: incumbent.census,
            recountCensus: incumbent.recount,
            releaseIncumbentAdmission: incumbent.releaseAdmission
          }
        : {}),
      // Only a confirmed Update anyway passes an uncounted census; plain Force defers it back to that confirm.
      force: options.pastUncountedTerminals ? true : intent === 'force' && 'live-terminals',
      appVersion,
      recordedNodeRuntimeProbe: true,
      localWslHost: true,
      nodeRuntimeDownload: WSL_NODE_RUNTIME_DOWNLOAD_BUDGET,
      onInstallLockWait: options.onInstallLockWait,
      ...extra
    }).catch((error: unknown) => {
      if (!signal?.aborted) {
        recordWslTavrodUpdateFailure(failureHost, incumbentVersion, {
          code: 'tavrod_update_failed',
          reason: errorMessage(error)
        })
      }
      throw error
    })
  const { deployed, woken } = await deployWslTavrodWithOneFence(
    slot,
    deployOnce,
    hints.deployPreRead(context.activationRecord)
  )
  if (deployed.outcome === 'installed-not-activated') {
    await removeFailedFreshWslTavrodInstall(slot, deployed)
    const failure = wslTavrodDeferralFailure(deployed)
    recordWslTavrodUpdateFailure(failureHost, incumbentVersion, failure)
    const restored =
      incumbentVersion && failure ? await readRestoredWslTavrodRecord(slot, incumbentVersion) : null
    if (restored) {
      // After rollback proof, serve the restored incumbent on this connect too.
      const retried = await admit(restored, 'connect')
      if ('outcome' in retried) {
        return retried
      }
    }
    const deferredUpdate: WslHostDeferredUpdate = {
      candidateVersion: deployed.fullVersion,
      code: await wslTavrodDeferralCode(slot, deployed, appVersion),
      reason: deployed.reason,
      incumbentVersion,
      forceable:
        isForceableTavrodDeferral(deployed) || deployed.code === TAVROD_ACTIVATION_POLICY_REFUSED_CODE
    }
    // Live-terminal deferrals keep the incumbent serving until Update/Force.
    if (
      incumbentVersion &&
      incumbent?.readiness &&
      isWaitingTavrodUpdateDeferral(deployed.code) &&
      // Another client may have activated since census; refuse stale incumbent assumptions.
      (await readTavrodActivationRecord(slot)).active === incumbentVersion
    ) {
      const serving = {
        fullVersion: incumbentVersion,
        readiness: incumbent.readiness
      }
      await pruneSupersededTavrodCandidates(slot, context.serverTarget, deployed.fullVersion)
      return { ...(await readyLaunch(serving)), deferredUpdate }
    }
    return { outcome: 'deferred', distro: name, ...deferredUpdate }
  }
  clearTavrodUpdateFailedThisLaunch(failureHost)
  options.onStage?.('connecting')
  // A holder, not a let: control flow would not see the probe closure set it.
  const launch: { mode: WslTavrodLaunchMode } = { mode: 'unknown' }
  const probe = async () => {
    const answer = await probeWslActiveTavrod(context, localTavrodDir, deployed.fullVersion, signal)
    probed = { fullVersion: deployed.fullVersion, pid: answer.pid }
    launch.mode = answer.launch
    return answer.readiness
  }
  let notWslHost: WslHostDeferredUpdate | null = null
  let readiness: ServeReadiness
  if (deployed.outcome === 'already-active') {
    // A stopped distro ended the active slot with it; the one-fence deploy already woke it.
    await (woken ? null : wakeAlreadyActiveTavrod(slot))
    // Why once more: on a distro still booting, the tavrod the wake saw serving can exit before
    // the probe; that is a stopped slot to start, not a failed connect.
    readiness = await probe().catch(async (error: unknown) => {
      if (!(error instanceof TavrodActiveReadinessError) || error.verdict !== 'exited') {
        throw error
      }
      // A `wsl --shutdown` during a no-boot connect must not be undone by this second wake.
      if (options.requireRunning && !(await options.requireRunning())) {
        throw new WslDistroNotRunningError(name)
      }
      await wakeAlreadyActiveTavrod(slot)
      return probe()
    })
    // Started without the WSL host marker (#43632): restart it as one when no terminal or chat runs.
    if (launch.mode === 'other') {
      const relaunch = await relaunchAsWslHost({
        environmentId: target.id,
        context,
        slot,
        fullVersion: deployed.fullVersion,
        paired: options.pairedOffer ?? null,
        moveRunning: isWslMoveUnderwayOnHost(userDataPath(), name),
        readIncumbent: options.readIncumbent,
        reprobe: async () => ({ readiness: await probe(), launch: launch.mode })
      })
      if (!relaunch.ready) {
        return { outcome: 'deferred', distro: name, ...relaunch.deferredUpdate }
      }
      readiness = relaunch.readiness ?? readiness
      notWslHost = relaunch.deferredUpdate
    }
  } else {
    readiness = await probe()
  }
  await pruneWslTavrodVersionsUntilClean(target.id, {
    slot,
    serverTarget: context.serverTarget,
    activeVersion: deployed.fullVersion,
    readiness
  })
  const ready = await readyLaunch({ fullVersion: deployed.fullVersion, readiness })
  return notWslHost ? { ...ready, deferredUpdate: notWslHost } : ready

  async function readyLaunch(serving: {
    fullVersion: string
    readiness: ServeReadiness
  }): Promise<Extract<WslTavrodLaunch, { outcome: 'ready' }>> {
    // The serving probe already read it; an admission that serves an incumbent did not.
    const pid =
      probed?.fullVersion === serving.fullVersion
        ? probed.pid
        : await readWslTavrodPid(context, serving.fullVersion, signal)
    return {
      outcome: 'ready',
      distro: name,
      distroId: await distroId,
      port: tavrodBoundPort(serving.readiness) ?? TAVROD_MANAGED_REMOTE_PORT,
      fullVersion: serving.fullVersion,
      pid,
      readiness: serving.readiness,
      holder: held.outcome,
      ...(adoption.outcome === 'adopted'
        ? { adoptedInstance: { version: adoption.version, pid: adoption.pid } }
        : {})
    }
  }
}

function userDataPath(): string {
  return getAppEnvironment().getPath('userData')
}
