/** Retry live fences later, clear abandoned bare fences, and require recovery for interrupted journaled state. */
import {
  tavrodActivationFenceExists,
  withStaleTavrodActivationRecoveryLock,
  type TavrodActivationLockOptions
} from './tavrod-activation-lock'
import { readTavrodActivationTransaction } from './tavrod-activation-transaction-store'
import { tavrodActivationFenceLockDir } from './tavrod-activation-transaction'
import { isRelayInstallLockStale } from '../install/remote-install-lock'
import { findExitedOwnLockToken } from './tavrod-exited-own-lock'
import { tavrodRemoteBaseDir } from '../install/tavrod-remote-windows-node'

export const TAVROD_ACTIVATION_FENCE_BUSY_CODE = 'tavrod_activation_fence_busy'
const TAVROD_ACTIVATION_RECOVERY_REQUIRED_CODE = 'tavrod_activation_recovery_required'

type TavrodActivationFenceRefusal = {
  code: string
  reason: string
  /** Bare stale fence cleared; the caller may retry immediately. */
  cleared?: true
}

export async function tavrodActivationFenceRefusal(
  options: TavrodActivationLockOptions,
  attempt: string
): Promise<TavrodActivationFenceRefusal> {
  const lockDir = tavrodActivationFenceLockDir(options.host, options.remoteHome)
  const journal = (await readTavrodActivationTransaction(options).catch(() => null)) !== null
  const baseDir = tavrodRemoteBaseDir(options.host, options.remoteHome)
  const stale =
    (await findExitedOwnLockToken(options, lockDir, { baseDir, guardsStateMutation: true })) !==
      null || (await isRelayInstallLockStale(options.conn, lockDir, options.host))
  if (stale && !journal && (await clearAbandonedFence(options))) {
    return {
      code: TAVROD_ACTIVATION_FENCE_BUSY_CODE,
      reason: `An abandoned fence held this host and was cleared; the ${attempt} is retried.`,
      cleared: true
    }
  }
  const stuck = stale || (journal && !(await tavrodActivationFenceExists(options).catch(() => true)))
  return stuck
    ? {
        code: TAVROD_ACTIVATION_RECOVERY_REQUIRED_CODE,
        reason: `An interrupted update or stop holds this host, so the ${attempt} did not start. Recover it first.`
      }
    : {
        code: TAVROD_ACTIVATION_FENCE_BUSY_CODE,
        reason: `Another run is changing this host’s Tavro server, so the ${attempt} did not start. It is retried on a later connect.`
      }
}

/** Drop a stale fence only after rechecking under takeover that no journal appeared. */
async function clearAbandonedFence(options: TavrodActivationLockOptions): Promise<boolean> {
  try {
    return await withStaleTavrodActivationRecoveryLock(options, async (lock) => {
      if (await readTavrodActivationTransaction(options)) {
        lock.retain()
        return false
      }
      return true
    })
  } catch {
    // Failed takeover leaves the fence intact for normal refusal classification.
    return false
  }
}
