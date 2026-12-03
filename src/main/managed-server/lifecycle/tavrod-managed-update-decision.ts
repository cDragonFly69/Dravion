import {
  compareAppVersions,
  isValidAppVersion
} from '../../../shared/app-lifecycle/identity/app-version'
import type { TavrodManagedPastLiveTerminals } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import type { TavrodActivationRecord } from '../activation/tavrod-activation-record'
import type { TavrodUpdateForce } from '../activation/tavrod-update-plan'
import {
  refuseTavrodHostDowngrade,
  type TavrodHostVersionRefusal
} from '../activation/tavrod-host-version-admission'

export type ManagedTavrodAutoUpdateSkip =
  | 'current'
  | 'no-template'
  | 'rolled-back'
  | 'failed-before'
  | 'migrating'
  | TavrodHostVersionRefusal

/** Connect honors all skips; Update retries local failures/rollbacks; Force also lifts version skips. */
export type TavrodUpdateIntent = 'connect' | 'update' | 'force'

export type ManagedTavrodAutoUpdatePlan =
  | { action: 'update' }
  | { action: 'skip'; reason: ManagedTavrodAutoUpdateSkip }

export function planManagedTavrodAutoUpdate(input: {
  record: TavrodActivationRecord
  candidateVersion: string | null
  appVersion: string
  failedBefore: boolean
}): ManagedTavrodAutoUpdatePlan {
  const { record, candidateVersion } = input
  if (!candidateVersion) {
    return { action: 'skip', reason: 'no-template' }
  }
  if (record.active === candidateVersion) {
    return { action: 'skip', reason: 'current' }
  }
  if (record.rolledBackFrom === candidateVersion) {
    return { action: 'skip', reason: 'rolled-back' }
  }
  const refusal = refuseTavrodHostDowngrade(record, candidateVersion, input.appVersion)
  if (refusal) {
    return { action: 'skip', reason: refusal }
  }
  // A stopped host has no serving fallback; retry even after a prior failed attempt.
  if (record.active === null && record.previous !== null) {
    return { action: 'update' }
  }
  return input.failedBefore ? { action: 'skip', reason: 'failed-before' } : { action: 'update' }
}

export function planTavrodUpdateForIntent(
  intent: TavrodUpdateIntent,
  input: Parameters<typeof planManagedTavrodAutoUpdate>[0]
): ManagedTavrodAutoUpdatePlan {
  if (intent === 'force') {
    return { action: 'update' }
  }
  if (intent === 'connect') {
    return planManagedTavrodAutoUpdate(input)
  }
  const { rolledBackFrom: _retried, ...record } = input.record
  return planManagedTavrodAutoUpdate({ ...input, record, failedBefore: false })
}

/** Full force over an uncounted census ends terminals tavrod runs itself, so it needs a confirmation, never a bare force. */
export function managedTavrodUpdateForce(input: {
  force?: boolean
  pastLiveTerminals?: TavrodManagedPastLiveTerminals
  /** The caller confirmed terminals tavrod runs itself end, as CLI `--force --yes` does. */
  endInProcessTerminals?: boolean
}): TavrodUpdateForce | undefined {
  if (input.pastLiveTerminals) {
    return input.pastLiveTerminals.uncounted ? true : 'live-terminals'
  }
  if (!input.force) {
    return input.force
  }
  return input.endInProcessTerminals === true ? true : 'live-terminals'
}

export function admitTavrodRecordForIntent(
  intent: TavrodUpdateIntent,
  appVersion: string
): (record: TavrodActivationRecord, candidateVersion: string) => string | null {
  return (record, candidateVersion) =>
    tavrodUpdateSkipRefusal(
      planTavrodUpdateForIntent(intent, {
        record,
        candidateVersion,
        appVersion,
        failedBefore: false
      }),
      record,
      candidateVersion,
      appVersion
    )
}

export function tavrodUpdateSkipRefusal(
  plan: ManagedTavrodAutoUpdatePlan,
  record: TavrodActivationRecord,
  candidateVersion: string,
  appVersion: string
): string | null {
  if (plan.action !== 'skip' || plan.reason === 'current') {
    return null
  }
  return plan.reason === 'rolled-back'
    ? `This host's server rolled back from ${candidateVersion}, so a connect does not activate ` +
        'it again; choose Update or Force to retry it.'
    : `Tavro ${record.activeAppVersion} last ran this host's server, newer than this ` +
        `Tavro (${appVersion}). Update Tavro to start it.`
}

/** Content hashes cannot order updates: compare Tavro versions, or for legacy hosts offer only this desktop's previously deferred build. */
export function availableManagedTavrodUpdate(input: {
  record: TavrodActivationRecord
  candidateVersion: string | null
  appVersion: string
  /** The build this desktop's last Update or connect deferred on this host. */
  deferredCandidateVersion: string | null
}): string | null {
  const { record, candidateVersion, appVersion } = input
  const hostAppVersion = record.activeAppVersion
  if (!candidateVersion || record.active === null || !isValidAppVersion(appVersion)) {
    return null
  }
  const ordered = hostAppVersion
    ? isValidAppVersion(hostAppVersion) && compareAppVersions(appVersion, hostAppVersion) >= 0
    : input.deferredCandidateVersion === candidateVersion
  if (!ordered) {
    return null
  }
  // Connect rules: a build the user rolled back from is not advertised again.
  const plan = planManagedTavrodAutoUpdate({
    record,
    candidateVersion,
    appVersion,
    failedBefore: false
  })
  return plan.action === 'update' ? candidateVersion : null
}

/** Update anyway was confirmed over one incumbent build; a build activated since then voids it. */
export function admitConfirmedIncumbent(
  admit: (record: TavrodActivationRecord, candidateVersion: string) => string | null,
  incumbentVersion: string | null
): (record: TavrodActivationRecord, candidateVersion: string) => string | null {
  return (record, candidateVersion) =>
    record.active !== incumbentVersion
      ? "This host's server changed since the update was confirmed. Review it and update again."
      : admit(record, candidateVersion)
}
