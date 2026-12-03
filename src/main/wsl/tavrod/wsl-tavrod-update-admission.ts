/** Reuse SSH update admission: keep newer, rolled-back or launch-rejected incumbents serving; fenced activation replans before committing. */
import {
  TAVROD_HOST_NEWER_DEFERRAL_CODE,
  TAVROD_UPDATE_WSL_MOVE_RUNNING_CODE,
  type WslHostDeferredUpdate
} from '../../../shared/remote-runtime/wsl-hosts/wsl-host-types'
import { refuseTavrodHostDowngrade } from '../../managed-server/activation/tavrod-host-version-admission'
import type { ServeReadiness } from '../../server/serve-readiness'
import type { TavrodActivationRecord } from '../../managed-server/activation/tavrod-activation-record'
import { readTavrodActivationRecord } from '../../managed-server/activation/tavrod-activation-record-store'
import { readTavrodActivationTransaction } from '../../managed-server/activation/tavrod-activation-transaction-store'
import { isWaitingTavrodUpdateDeferral } from '../../managed-server/lifecycle/tavrod-managed-auto-update'
import {
  tavrodUpdateSkipRefusal,
  planTavrodUpdateForIntent,
  type ManagedTavrodAutoUpdatePlan,
  type TavrodUpdateIntent
} from '../../managed-server/lifecycle/tavrod-managed-update-decision'
import {
  tavrodUpdateFailureThisLaunch,
  recordTavrodUpdateFailedThisLaunch,
  type TavrodUpdateFailure,
  type TavrodUpdateFailureHost
} from '../../managed-server/lifecycle/tavrod-managed-update-failure-memory'
import { TAVROD_ACTIVATION_POLICY_REFUSED_CODE } from '../../managed-server/activation/tavrod-installed-activation'
import type { TavrodSlotOptions } from '../../managed-server/activation/tavrod-recovery-slot'
import { adoptRunningTavrodVersion } from '../../managed-server/activation/tavrod-running-version-adoption'
import type { WslTavrodLaunch } from './wsl-tavrod-launch-contract'

type WslTavrodReadyLaunch = Extract<WslTavrodLaunch, { outcome: 'ready' }>

export type WslTavrodUpdateAdmission =
  | {
      action: 'serve'
      version: string
      readiness: ServeReadiness
      deferredUpdate: WslHostDeferredUpdate | null
    }
  /** Another run holds the host fence; a later connect adopts or deploys. */
  | { action: 'defer'; deferredUpdate: WslHostDeferredUpdate }
  /** Deploy this app's build on this record. */
  | { action: 'deploy'; record: TavrodActivationRecord }

export async function admitWslTavrodUpdate(args: {
  slot: TavrodSlotOptions
  record: TavrodActivationRecord
  candidateVersion: string
  appVersion: string
  host: TavrodUpdateFailureHost
  intent: TavrodUpdateIntent
  /** A project move to this distro runs here: a redeploy would cut it off, even when forced. */
  moveRunning?: boolean
}): Promise<WslTavrodUpdateAdmission> {
  const { record, candidateVersion, appVersion } = args
  if (!record.active) {
    return { action: 'deploy', record }
  }
  const failure = tavrodUpdateFailureThisLaunch(args.host)
  const plan = planTavrodUpdateForIntent(args.intent, {
    record,
    candidateVersion,
    appVersion,
    failedBefore: failure !== null
  })
  const heldForMove = args.moveRunning === true && plan.action === 'update'
  if (!heldForMove && (plan.action !== 'skip' || plan.reason === 'current')) {
    return { action: 'deploy', record }
  }
  const adopted = await adoptRunningTavrodVersion(args.slot, record, candidateVersion)
  if (!adopted) {
    // Nothing active any more: deploy on the record the wake read; its fenced admission re-plans.
    return { action: 'deploy', record: await readTavrodActivationRecord(args.slot) }
  }
  if ('outcome' in adopted) {
    const { candidateVersion: version, code, reason, forceable } = adopted
    return {
      action: 'defer',
      deferredUpdate: { candidateVersion: version, code, reason, forceable: forceable === true }
    }
  }
  return {
    action: 'serve',
    version: adopted.version,
    readiness: adopted.readiness,
    deferredUpdate:
      adopted.version === candidateVersion
        ? null
        : heldForMove
          ? {
              candidateVersion,
              code: TAVROD_UPDATE_WSL_MOVE_RUNNING_CODE,
              reason:
                'A project is moving to this WSL host; its server updates once the move finishes.',
              forceable: false
            }
          : skippedUpdateHint(plan, failure, record, candidateVersion, appVersion)
  }
}

/** The launch an admission ends in, or the record to deploy on. */
export async function admitWslTavrodLaunch(
  args: Parameters<typeof admitWslTavrodUpdate>[0],
  distro: string,
  readyLaunch: (serving: {
    fullVersion: string
    readiness: ServeReadiness
  }) => Promise<WslTavrodReadyLaunch>
): Promise<WslTavrodLaunch | TavrodActivationRecord> {
  const admission = await admitWslTavrodUpdate(args)
  if (admission.action === 'deploy') {
    return admission.record
  }
  if (admission.action === 'defer') {
    return { outcome: 'deferred', distro, ...admission.deferredUpdate }
  }
  const ready = await readyLaunch({
    fullVersion: admission.version,
    readiness: admission.readiness
  })
  return admission.deferredUpdate ? { ...ready, deferredUpdate: admission.deferredUpdate } : ready
}

/** Offer Update/Force for retriable host deferrals; newer hosts get no hint because Update cannot change that refusal. */
function skippedUpdateHint(
  plan: ManagedTavrodAutoUpdatePlan,
  failure: TavrodUpdateFailure | null,
  record: TavrodActivationRecord,
  candidateVersion: string,
  appVersion: string
): WslHostDeferredUpdate | null {
  if (plan.action !== 'skip') {
    return null
  }
  if (plan.reason === 'failed-before' && failure) {
    return { candidateVersion, ...failure, forceable: true }
  }
  const refusal =
    plan.reason === 'rolled-back'
      ? tavrodUpdateSkipRefusal(plan, record, candidateVersion, appVersion)
      : null
  return refusal
    ? {
        candidateVersion,
        code: TAVROD_ACTIVATION_POLICY_REFUSED_CODE,
        reason: refusal,
        forceable: true
      }
    : null
}

/** Do not retry rejected/thrown incumbent updates this launch, matching SSH. Waits/policy refusals never attempted activation and record no failure. */
export function recordWslTavrodUpdateFailure(
  host: TavrodUpdateFailureHost,
  incumbentVersion: string | null,
  failure: TavrodUpdateFailure | null
): void {
  if (incumbentVersion && failure) {
    recordTavrodUpdateFailedThisLaunch(host, failure)
  }
}

export function wslTavrodDeferralFailure(deployed: {
  code: string
  reason: string
}): TavrodUpdateFailure | null {
  return isWaitingTavrodUpdateDeferral(deployed.code) ||
    deployed.code === TAVROD_ACTIVATION_POLICY_REFUSED_CODE
    ? null
    : { code: deployed.code, reason: deployed.reason }
}

/** A policy refusal over a host a newer Tavro runs gets its own code: an Update cannot pass it. */
export async function wslTavrodDeferralCode(
  slot: TavrodSlotOptions,
  deployed: { code: string; fullVersion: string },
  appVersion: string
): Promise<string> {
  if (deployed.code !== TAVROD_ACTIVATION_POLICY_REFUSED_CODE) {
    return deployed.code
  }
  const record = await readTavrodActivationRecord(slot).catch(() => null)
  return record && refuseTavrodHostDowngrade(record, deployed.fullVersion, appVersion)
    ? TAVROD_HOST_NEWER_DEFERRAL_CODE
    : deployed.code
}

/** The record only once the incumbent is back and no journal awaits recovery; else null. */
export async function readRestoredWslTavrodRecord(
  slot: TavrodSlotOptions,
  incumbent: string
): Promise<TavrodActivationRecord | null> {
  // Unreadable transaction state proves no restoration; preserve the rejection.
  if (await readTavrodActivationTransaction(slot).catch(() => true)) {
    return null
  }
  const record = await readTavrodActivationRecord(slot).catch(() => null)
  return record?.active === incumbent ? record : null
}
