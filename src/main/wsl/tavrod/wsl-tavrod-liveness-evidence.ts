import type { WslRunningDistrosRead } from '../discovery/wsl-background-distro-gate'
import { wslDistroHolderKey } from '../discovery/wsl-distro-holder-record'
import type { WslGuestIdentity } from '../execution/wsl-guest-process-identity'
import type { Trigger, WslTavrodLivenessDependencies } from './wsl-tavrod-liveness-state'
import { nextWslLivenessProbe, type WslLivenessEvidence } from './wsl-tavrod-liveness-verdict'
import type { WslTavrodWatch } from './wsl-tavrod-watch'

/** How long a failed exit waits before trusting a list that still shows its distro running. */
export const EXIT_SETTLE_MS = 500

export function failedExit(trigger: Trigger): boolean {
  return trigger !== 'heartbeat' && trigger.source !== 'verify' && trigger.code !== 0
}

export function confirmsRunning(running: WslRunningDistrosRead, key: string): boolean {
  return (
    running.status === 'confirmed' &&
    running.distros.some((candidate) => wslDistroHolderKey(candidate) === key)
  )
}

/** Asks only what the classifier still needs, in order: identity, then tavrod's port. */
export async function gatherWslLivenessEvidence(
  evidence: WslLivenessEvidence,
  probes: {
    readIdentity: () => Promise<WslGuestIdentity | null>
    probePort: () => Promise<WslTavrodWatch['signal']>
  }
): Promise<WslLivenessEvidence> {
  for (let probe = nextWslLivenessProbe(evidence); probe; probe = nextWslLivenessProbe(evidence)) {
    if (probe === 'identity') {
      evidence.identity = await probes.readIdentity()
    } else {
      evidence.tavrodPort = await probes.probePort()
    }
  }
  return evidence
}

/** Visible work relaunches an exited tavrod, unless it said it stopped idle: then it stays down
 *  until the user needs it, or the open desktop would undo every idle stop (#46567). */
export async function revives(
  deps: Pick<WslTavrodLivenessDependencies, 'wasIdleStopped' | 'hasUserVisibleWork'>,
  distro: string
): Promise<boolean> {
  return !deps.wasIdleStopped?.(distro) && (await deps.hasUserVisibleWork(distro))
}
