/**
 * A same-version WSL connect takes one activation fence instead of two: the deploy confirms the
 * slot is installed and skips its own fence, then the wake's fence re-reads the record and starts
 * the slot if it stopped. A fence the snapshot saw held, another version active by then, or a busy
 * fence all run the full deploy and wake, as before.
 */
import type { TavrodActivationRecord } from '../../managed-server/activation/tavrod-activation-record'
import { wakeExpectedTavrodUnderOneFence } from '../../managed-server/lifecycle/tavrod-managed-wake'
import type {
  TavrodDeployOptions,
  TavrodDeployResult
} from '../../managed-server/install/tavrod-remote-deploy'
import type { TavrodSlotOptions } from '../../managed-server/activation/tavrod-recovery-slot'

type DeployExtra = Pick<TavrodDeployOptions, 'preRead' | 'sameVersionFencedByCaller'>

export async function deployWslTavrodWithOneFence(
  slot: TavrodSlotOptions,
  deploy: (extra: DeployExtra) => Promise<TavrodDeployResult>,
  hinted: { preRead?: { record: TavrodActivationRecord; fenceOpen: boolean } }
): Promise<{ deployed: TavrodDeployResult; woken: boolean }> {
  if (!hinted.preRead?.fenceOpen) {
    return { deployed: await deploy(hinted), woken: false }
  }
  const first = await deploy({ ...hinted, sameVersionFencedByCaller: true })
  if (first.outcome !== 'already-active') {
    return { deployed: first, woken: false }
  }
  const wake = await wakeExpectedTavrodUnderOneFence(slot, first.fullVersion)
  if (wake.outcome === 'replan' || wake.outcome === 'fenced') {
    // The host moved since the snapshot, so this deploy takes no hints.
    return { deployed: await deploy({}), woken: false }
  }
  if (wake.outcome === 'recovery-refused') {
    throw new Error(wake.reason)
  }
  return { deployed: first, woken: true }
}
