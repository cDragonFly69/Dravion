import { evaluateTavrodActivation, type TavrodActivationVerdict } from './tavrod-activation-gate'
import { tavrodActivationTransactionRoot } from './tavrod-activation-transaction'
import type { TavrodReadinessParse } from '../install/tavrod-remote-launch'
import {
  launchTavrodAndAwaitReadiness,
  type TavrodRemoteExecTarget
} from '../install/tavrod-remote-runtime-control'
import { isUnconfirmedSshCommandTermination } from '../../ssh/remote-exec/remote-exec-command'

type CandidateLaunchTarget = Parameters<typeof launchTavrodAndAwaitReadiness>[0] &
  TavrodRemoteExecTarget & {
    remoteHome: string
    nodePath: string
    userDataDir: string
    bindHost: string
    port: number
  }

/** Rethrow unconfirmed SSH cleanup: it provides no candidate evidence and must never mean rejection. */
export async function launchAndJudgeTavrodSlot(
  options: CandidateLaunchTarget,
  slot: { remoteInstallDir: string; fullVersion: string; buildHash: string }
): Promise<{ verdict: TavrodActivationVerdict; launchError: unknown }> {
  let parsed: TavrodReadinessParse | null = null
  let launchError: unknown
  try {
    parsed = await launchTavrodAndAwaitReadiness(options, {
      remoteInstallDir: slot.remoteInstallDir,
      nodePath: options.nodePath,
      fullVersion: slot.fullVersion,
      userDataDir: options.userDataDir,
      bindHost: options.bindHost,
      port: options.port,
      activationRoot: tavrodActivationTransactionRoot(options.host, options.remoteHome)
    })
  } catch (error) {
    if (isUnconfirmedSshCommandTermination(error)) {
      throw error
    }
    launchError = error
  }
  const verdict = evaluateTavrodActivation(parsed?.state === 'ready' ? parsed.readiness : null, {
    buildHash: slot.buildHash,
    fullVersion: slot.fullVersion
  })
  return { verdict, launchError }
}
