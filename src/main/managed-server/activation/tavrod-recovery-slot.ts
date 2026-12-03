/** Only positive host evidence proves slot exit. Unanswered probes stay unverifiable and never authorize starting a second slot. */
import type { ServeReadiness } from '../../server/serve-readiness'
import type { TavrodActivationExpectation } from './tavrod-activation-gate'
import { TAVROD_INSTALL_MODEL } from '../install/remote-install-model'
import { computeRemoteInstallDir } from '../install/remote-versioned-install'
import { readRemoteTavrodBuildHash } from '../install/tavrod-remote-build-hash'
import {
  launchTavrodSlotAndAwaitReadiness,
  TavrodActiveReadinessError,
  probeActiveTavrodReadiness
} from './tavrod-active-readiness'
import {
  tavrodLivenessProbeCommand,
  tavrodLivenessProvenExited,
  parseTavrodLiveness,
  type TavrodLiveness
} from '../install/tavrod-remote-launch'
import {
  parseTavrodStopOutcome,
  stopTavrodCommand,
  type TavrodStopOutcome
} from '../install/tavrod-remote-process-control'
import {
  execTavrodRemote,
  type TavrodRemoteExecTarget
} from '../install/tavrod-remote-runtime-control'
import { tavrodActivationTransactionRoot } from './tavrod-activation-transaction'
import {
  initialTavrodActivationAdmissionCommand,
  parseInitialTavrodActivationAdmission
} from './tavrod-initial-activation-admission'

export const TAVROD_SLOT_STOP_WAIT_SECONDS = 20

export type TavrodSlotOptions = TavrodRemoteExecTarget & {
  remoteHome: string
  /** Host Node for legacy slots only; a slot's own runtime marker wins. */
  nodePath: string
  userDataDir: string
  bindHost: string
  port: number
  readinessTimeoutMs?: number
  sleep?: (ms: number) => Promise<void>
}

export type TavrodSlotIdentity = { version: string; remoteDir: string; buildHash: string }

function expectation(identity: TavrodSlotIdentity): TavrodActivationExpectation {
  return { buildHash: identity.buildHash, fullVersion: identity.version }
}

export function tavrodSlotDir(options: TavrodSlotOptions, version: string): string {
  return computeRemoteInstallDir(TAVROD_INSTALL_MODEL, options.remoteHome, version)
}

/** Hash installed bytes so readiness must prove the same build. */
export async function resolveTavrodSlotIdentity(
  options: TavrodSlotOptions,
  version: string
): Promise<TavrodSlotIdentity> {
  const remoteDir = tavrodSlotDir(options, version)
  return { version, remoteDir, buildHash: await readRemoteTavrodBuildHash(options, remoteDir) }
}

export function launchTavrodSlot(
  options: TavrodSlotOptions,
  identity: TavrodSlotIdentity
): Promise<ServeReadiness> {
  return launchTavrodSlotAndAwaitReadiness(
    options,
    {
      remoteInstallDir: identity.remoteDir,
      nodePath: options.nodePath,
      fullVersion: identity.version,
      userDataDir: options.userDataDir,
      bindHost: options.bindHost,
      port: options.port,
      // Every SSH launch is client-managed, so every one may idle out and be woken on connect.
      activationRoot: tavrodActivationTransactionRoot(options.host, options.remoteHome)
    },
    expectation(identity)
  )
}

/** Proves the slot serves, starting it only on proven exit. */
export async function ensureTavrodSlotServing(
  options: TavrodSlotOptions,
  identity: TavrodSlotIdentity
): Promise<ServeReadiness> {
  const liveness = parseTavrodLiveness(
    await execTavrodRemote(options, tavrodLivenessProbeCommand(options.host, identity.remoteDir))
  )
  if (liveness === 'LIVE') {
    return probeActiveTavrodReadiness(
      { ...options, remoteInstallDir: identity.remoteDir },
      expectation(identity)
    )
  }
  if (!tavrodLivenessProvenExited(liveness)) {
    throw new TavrodActiveReadinessError(
      'unverifiable',
      `tavrod ${identity.version} process state is unverifiable.`
    )
  }
  return launchTavrodSlot(options, identity)
}

/** `justLaunched` only for a slot this run started; otherwise the readiness PID must agree. */
export async function stopTavrodSlot(
  options: TavrodSlotOptions,
  remoteDir: string,
  justLaunched: boolean
): Promise<TavrodStopOutcome> {
  return parseTavrodStopOutcome(
    await execTavrodRemote(
      options,
      stopTavrodCommand(
        options.host,
        remoteDir,
        justLaunched
          ? { waitSeconds: TAVROD_SLOT_STOP_WAIT_SECONDS, justLaunched: true }
          : { waitSeconds: TAVROD_SLOT_STOP_WAIT_SECONDS, nodePath: options.nodePath }
      )
    )
  )
}

type TavrodSlotQuiescence = 'exited' | 'other-slot-serving'

/** Prove candidate exit before replacing state and rule out another running slot, unless it already serves. Missing PID files prove nothing: SSH may drop after nohup but before $! is recorded, so inspect data-root ownership. */
export async function quiesceInterruptedTavrodSlot(
  options: TavrodSlotOptions,
  /** `null` when nothing was launched, so only `otherSlot` needs ruling out. */
  version: string | null,
  otherSlot: TavrodSlotIdentity | null
): Promise<TavrodSlotQuiescence> {
  const remoteDir = version === null ? null : tavrodSlotDir(options, version)
  const stopped =
    remoteDir === null ? 'already-exited' : await stopTavrodSlot(options, remoteDir, false)
  let exited = stopped === 'stopped' || stopped === 'already-exited'
  if ((stopped === 'unknown' || stopped === 'unconfirmed') && remoteDir !== null) {
    // No verified answer, e.g. the slot died before readiness; liveness decides.
    exited = tavrodLivenessProvenExited(await slotLiveness(options, remoteDir))
  }
  if (otherSlot) {
    const other = await slotLiveness(options, otherSlot.remoteDir)
    if (other === 'LIVE' && (exited || stopped === 'no-pid')) {
      // The serving slot holds the instance lock, so a PID-less launch cannot own the state.
      await probeActiveTavrodReadiness(
        { ...options, remoteInstallDir: otherSlot.remoteDir },
        expectation(otherSlot)
      )
      return 'other-slot-serving'
    }
    if (!tavrodLivenessProvenExited(other)) {
      throw new TavrodActiveReadinessError(
        'unverifiable',
        `tavrod ${version ?? 'candidate'} (${stopped}) and ${otherSlot.version} (${other}) cannot both be ` +
          'ruled out as owners of the shared state; it was not replaced.'
      )
    }
  }
  if (!exited && stopped === 'no-pid' && remoteDir !== null) {
    const admission = parseInitialTavrodActivationAdmission(
      await execTavrodRemote(
        options,
        initialTavrodActivationAdmissionCommand(
          options.host,
          options.userDataDir,
          remoteDir,
          options.nodePath
        )
      )
    )
    exited = admission.decision === 'proceed'
  }
  if (!exited) {
    throw new TavrodActiveReadinessError(
      'unverifiable',
      `tavrod ${version ?? 'candidate'} could not be confirmed stopped (${stopped}); replacing its state would be unsafe.`
    )
  }
  return 'exited'
}

export async function slotLiveness(
  options: TavrodSlotOptions,
  remoteDir: string
): Promise<TavrodLiveness> {
  return parseTavrodLiveness(
    await execTavrodRemote(options, tavrodLivenessProbeCommand(options.host, remoteDir))
  )
}
