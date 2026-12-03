/** A slot this connect uploaded whose candidate then failed its start check is deleted, so the next connect re-uploads it instead of relaunching the same broken bytes. */
import { readTavrodActivationRecord } from '../../managed-server/activation/tavrod-activation-record-store'
import { tavrodGcPinnedDirNames } from '../../managed-server/activation/tavrod-activation-record'
import {
  probeTavrodSlotReadiness,
  provenLiveDaemonVersion
} from '../../managed-server/lifecycle/tavrod-managed-version-gc'
import { withTavrodActivationLock } from '../../managed-server/activation/tavrod-activation-lock'
import { removeRemoteInstallVersionDir } from '../../managed-server/install/remote-install-gc'
import {
  TAVROD_INSTALL_MODEL,
  remoteInstallDirName
} from '../../managed-server/install/remote-install-model'
import { readTavrodGcTransactionPins } from '../../managed-server/activation/tavrod-gc-transaction-pins'
import {
  tavrodSlotDir,
  type TavrodSlotOptions
} from '../../managed-server/activation/tavrod-recovery-slot'
import type { TavrodDeployResult } from '../../managed-server/install/tavrod-remote-deploy'
import { isWslTavrodSlotInUse } from './wsl-tavrod-slot-process-probe'

export async function removeFailedFreshWslTavrodInstall(
  slot: TavrodSlotOptions,
  deployed: TavrodDeployResult
): Promise<void> {
  if (
    deployed.outcome !== 'installed-not-activated' ||
    !deployed.startCheckFailed ||
    !deployed.freshlyInstalled
  ) {
    return
  }
  const version = deployed.fullVersion
  try {
    // Under the activation fence, so no activator can preflight or launch this slot meanwhile.
    const outcome = await withTavrodActivationLock(
      slot,
      async () => {
        if (!(await mayRemove(slot, version))) {
          return 'pinned'
        }
        const removed = await removeRemoteInstallVersionDir(
          slot.conn,
          TAVROD_INSTALL_MODEL,
          tavrodSlotDir(slot, version),
          slot.host,
          { isDirLive: (dir) => isWslTavrodSlotInUse(slot, dir) }
        )
        return removed ? 'removed' : 'in-use'
      },
      () => 'fenced'
    )
    console.warn(
      outcome === 'removed'
        ? `[wsl-tavrod] Removed tavrod ${version}, which failed its start check after install.`
        : `[wsl-tavrod] Kept failed tavrod ${version} (${outcome}): it may still be in use.`
    )
  } catch (error) {
    // The connect already failed; a cleanup error must not replace its reason.
    console.warn(`[wsl-tavrod] Could not remove failed tavrod ${version}:`, error)
  }
}

/** The GC's pins: active, rollback target, the active daemon's build and any journaled slot. */
async function mayRemove(slot: TavrodSlotOptions, version: string): Promise<boolean> {
  const dirName = remoteInstallDirName(TAVROD_INSTALL_MODEL, version)
  const record = await readTavrodActivationRecord(slot)
  // Nothing active serves terminals; a daemon the rejected candidate left here is caught by the process probe.
  const liveDaemonVersion = record.active
    ? provenLiveDaemonVersion(await probeTavrodSlotReadiness(slot, record.active))
    : null
  if (liveDaemonVersion === undefined) {
    return false
  }
  if (tavrodGcPinnedDirNames(record, liveDaemonVersion).includes(dirName)) {
    return false
  }
  const transaction = await readTavrodGcTransactionPins(slot, { callerHoldsFence: true })
  return transaction.state === 'pinned' && !transaction.dirNames.includes(dirName)
}
