import { TavrodCrashLoopError, wakeManagedTavrodUnlessCrashLooping } from './tavrod-managed-crash-loop'
import { wakeStoppedManagedTavrod } from './tavrod-managed-wake'
import type { TavrodSlotOptions } from '../activation/tavrod-recovery-slot'

/** Already-active deploys launch nothing; wake that slot only on proven exit, including after reboot. Return whether it was started. */
export async function wakeAlreadyActiveTavrod(
  options: TavrodSlotOptions,
  /** SSH-managed hosts share the crash-loop brake with every other automatic wake. */
  managed?: { environmentId: string; hostLabel: string }
): Promise<boolean> {
  const wake = managed
    ? await wakeManagedTavrodUnlessCrashLooping(managed.environmentId, managed.hostLabel, options)
    : await wakeStoppedManagedTavrod(options)
  if (wake.outcome === 'crash-loop') {
    throw new TavrodCrashLoopError(wake.detail)
  }
  if (wake.outcome === 'recovery-refused') {
    throw new Error(wake.reason)
  }
  return wake.outcome === 'started'
}
