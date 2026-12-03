import { writeTavrodActivationRecord } from '../activation/tavrod-activation-record-store'
import type { TavrodActivationRecoveryResult } from '../activation/tavrod-activation-recovery'
import type { TavrodDecommissionRecoveryPlan } from './tavrod-decommission-transaction'
import { settleTavrodDecommissionStop } from './tavrod-decommission-stop'
import {
  tavrodLivenessProbeCommand,
  tavrodLivenessProvenExited,
  parseTavrodLiveness
} from '../install/tavrod-remote-launch'
import { execTavrodRemote } from '../install/tavrod-remote-runtime-control'
import {
  ensureTavrodSlotServing,
  tavrodSlotDir,
  resolveTavrodSlotIdentity,
  type TavrodSlotOptions
} from '../activation/tavrod-recovery-slot'

/** Only proven exit clears an interrupted decommission journal. */
export async function reconcileTavrodDecommission(
  options: TavrodSlotOptions,
  plan: TavrodDecommissionRecoveryPlan
): Promise<TavrodActivationRecoveryResult> {
  if (plan.action === 'keep-serving') {
    const identity = await resolveTavrodSlotIdentity(options, plan.version)
    return {
      outcome: 'recovered',
      resolution: 'restored-incumbent',
      activeVersion: plan.version,
      readiness: await ensureTavrodSlotServing(options, identity)
    }
  }
  if (plan.action === 'resume-stop') {
    const settlement = await settleTavrodDecommissionStop(options, plan.request)
    if (settlement.state === 'unsettled') {
      return {
        outcome: 'refused',
        verdict: settlement.verdict,
        code: 'tavrod_recovery_decommission_unsettled',
        reason: settlement.reason
      }
    }
    if (settlement.state === 'withdrawn') {
      return reconcileTavrodDecommission(options, {
        action: 'keep-serving',
        version: plan.request.version
      })
    }
    return reconcileTavrodDecommission(options, {
      action: 'confirm-decommissioned',
      version: plan.request.version,
      record: plan.record
    })
  }
  // Live or unanswered slots retain the fence; only proven exit permits commit.
  const liveness = parseTavrodLiveness(
    await execTavrodRemote(
      options,
      tavrodLivenessProbeCommand(options.host, tavrodSlotDir(options, plan.version))
    )
  )
  if (!tavrodLivenessProvenExited(liveness)) {
    return {
      outcome: 'refused',
      verdict: liveness === 'LIVE' ? 'live' : 'unverifiable',
      code: 'tavrod_recovery_decommissioned_slot_not_exited',
      reason: `tavrod ${plan.version} is recorded as stopped but is ${liveness.toLowerCase()}.`
    }
  }
  if (plan.record) {
    await writeTavrodActivationRecord(options, plan.record)
  }
  return { outcome: 'recovered', resolution: 'committed', activeVersion: null, readiness: null }
}
