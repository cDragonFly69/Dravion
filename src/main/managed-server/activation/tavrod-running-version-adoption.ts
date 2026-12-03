/** Pair with an already-running foreign build before considering update; an unpaired first deploy cannot census its terminals. */
import type { ServeReadiness } from '../../server/serve-readiness'
import type { TavrodManagedDeferral } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import { tavrodActivationFenceRefusal } from './tavrod-activation-fence-hold'
import { TavrodActiveReadinessError, probeActiveTavrodReadiness } from './tavrod-active-readiness'
import type { TavrodActivationRecord } from './tavrod-activation-record'
import { readTavrodActivationRecord } from './tavrod-activation-record-store'
import { wakeStoppedManagedTavrod } from '../lifecycle/tavrod-managed-wake'
import { resolveTavrodSlotIdentity, type TavrodSlotOptions } from './tavrod-recovery-slot'

export type TavrodRunningAdoption = {
  version: string
  readiness: ServeReadiness
  /** Reads the adopted slot's readiness again, e.g. after it rebinds its port. */
  reprobe: () => Promise<ServeReadiness>
}

/** No foreign activation returns null for normal deploy. A held peer fence defers: deploying without pairing would only fail census (#28833). */
export async function adoptRunningTavrodVersion(
  slot: TavrodSlotOptions,
  record: TavrodActivationRecord,
  localVersion: string,
  retryClearedFence = true
): Promise<TavrodRunningAdoption | TavrodManagedDeferral | null> {
  if (!record.active || record.active === localVersion) {
    return null
  }
  // Wake only on proven server exit; idle stops leave daemon terminals alive.
  const wake = await wakeStoppedManagedTavrod(slot)
  switch (wake.outcome) {
    // Another desktop stopped it meanwhile; the deploy's own gates decide.
    case 'not-activated':
      return null
    case 'fenced': {
      // E.g. another desktop starting it after a reboot; a later connect pairs with it.
      const { cleared, ...refusal } = await tavrodActivationFenceRefusal(slot, 'server start')
      if (cleared && retryClearedFence) {
        return adoptRunningTavrodVersion(slot, record, localVersion, false)
      }
      return { outcome: 'deferred', candidateVersion: localVersion, ...refusal, forceable: false }
    }
    case 'unverifiable':
      throw new TavrodActiveReadinessError(
        'unverifiable',
        `Tavro ${record.active} runs this host's server, but its process state is unverifiable, ` +
          'so it was left as it is. Try connecting again.'
      )
    case 'recovery-refused':
      throw new Error(wake.reason)
    case 'serving':
    case 'started':
      break
  }
  // Re-read activation because wake follows peer changes to the current record.
  const active = (await readTavrodActivationRecord(slot)).active
  if (!active || active === localVersion) {
    return null
  }
  const identity = await resolveTavrodSlotIdentity(slot, active)
  const reprobe = () =>
    probeActiveTavrodReadiness(
      { ...slot, remoteInstallDir: identity.remoteDir },
      { buildHash: identity.buildHash, fullVersion: identity.version }
    )
  return { version: active, readiness: await reprobe(), reprobe }
}
