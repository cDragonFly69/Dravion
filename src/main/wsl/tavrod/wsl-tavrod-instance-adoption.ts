/** Adopt serving unrecorded tavrod under the activation fence only when lock, readiness and installed build identify the same process. Never kill it without census; launching another loses the instance lock. Normal update admission handles version changes. */
import { TAVROD_LOCK_FILE_NAME } from '../../tavrod/instance-lock/tavrod-instance-lock'
import {
  parseTavrodInstanceLockRecord,
  type TavrodLockRecord
} from '../../tavrod/instance-lock/tavrod-instance-lock-record'
import { compareTavrodProcessIdentity } from '../../tavrod/instance-lock/tavrod-process-start-time'
import type { TavrodActivationRecord } from '../../managed-server/activation/tavrod-activation-record'
import {
  readTavrodActivationRecord,
  writeTavrodActivationRecord
} from '../../managed-server/activation/tavrod-activation-record-store'
import { evaluateTavrodActivation } from '../../managed-server/activation/tavrod-activation-gate'
import { withTavrodActivationLock } from '../../managed-server/activation/tavrod-activation-lock'
import { sameTavrodActivationRecord } from '../../managed-server/activation/tavrod-activation-transaction'
import { readTavrodActivationTransaction } from '../../managed-server/activation/tavrod-activation-transaction-store'
import { readRemoteTavrodManagedStopTarget } from '../../managed-server/lifecycle/tavrod-managed-remote-stop'
import {
  tavrodSlotDir,
  resolveTavrodSlotIdentity,
  type TavrodSlotOptions
} from '../../managed-server/activation/tavrod-recovery-slot'
import { TAVROD_PID_FILENAME } from '../../managed-server/install/tavrod-remote-host-support'
import {
  parseTavrodReadinessWaitOutput,
  readTavrodReadinessNowCommand
} from '../../managed-server/install/tavrod-remote-readiness-wait'
import { readBoundedTavrodRemoteRecord } from '../../managed-server/install/tavrod-remote-record-file'
import { execTavrodRemote } from '../../managed-server/install/tavrod-remote-runtime-control'
import {
  TAVROD_INSTALL_MODEL,
  remoteInstallDirName,
  remoteInstallVersionDirRegex
} from '../../managed-server/install/remote-install-model'
import { quotePosixShell } from '../../../shared/shell/launch/shell-argument-quoting'
import { joinRemotePath } from '../../ssh/remote-host/ssh-remote-platform'
import {
  readWslGuestIdentity,
  wslGuestTavrodIncarnation,
  type WslGuestIdentity
} from '../execution/wsl-guest-process-identity'
import type { WslTavrodInstanceLockRead } from './wsl-tavrod-connect-state-snapshot'

const LOCK_RECORD_MAX_BYTES = 64 * 1024
const UNRECORDED_TAVROD_CODE = 'wsl_tavrod_unrecorded_instance_unverifiable'

export type WslTavrodAdoption =
  | { outcome: 'none' }
  | { outcome: 'adopted'; version: string; pid: number; record: TavrodActivationRecord }

export class WslTavrodUnrecordedInstanceError extends Error {
  readonly code = UNRECORDED_TAVROD_CODE
  constructor(message: string) {
    super(message)
    this.name = 'WslTavrodUnrecordedInstanceError'
  }
}

type LockHolder = { pid: number; version: string }

async function readLiveLockHolder(
  slot: TavrodSlotOptions,
  preRead?: WslTavrodInstanceLockRead
): Promise<LockHolder | null> {
  const lockPath = joinRemotePath(slot.host, slot.userDataDir, TAVROD_LOCK_FILE_NAME)
  const read =
    preRead ?? (await readBoundedTavrodRemoteRecord(slot, lockPath, LOCK_RECORD_MAX_BYTES))
  const lock = read.state === 'present' ? parseTavrodInstanceLockRecord(read.raw) : null
  // Desktop-role or malformed locks identify no tavrod to adopt.
  if (!lock || lock.role === 'desktop') {
    return null
  }
  // Adopt only proven-live holders; otherwise let the host's instance lock arbitrate launch.
  // The snapshot's identity counts only if it was read for this same pid.
  const known =
    preRead?.state === 'present' && preRead.holder?.pid === lock.pid ? preRead.holder.guest : null
  return (await lockHolderLiveness(slot, lock, known)) === 'live'
    ? { pid: lock.pid, version: lock.version }
    : null
}

type LockHolderLiveness = 'live' | 'unverifiable' | 'exited'

/** A PID is no identity after a distro restart reuses it: the lock's boot id and start ticks are. */
async function lockHolderLiveness(
  slot: TavrodSlotOptions,
  lock: TavrodLockRecord,
  known: WslGuestIdentity | null = null
): Promise<LockHolderLiveness> {
  const guest = known ?? (await readWslGuestIdentity(slot.conn, lock.pid))
  if (!guest) {
    return 'unverifiable'
  }
  const incarnation = wslGuestTavrodIncarnation(guest)
  // The guest answered, and no process has that PID.
  if (!incarnation) {
    return 'exited'
  }
  // Compare boot IDs case-insensitively because readers normalize them.
  const recorded = lock.bootId ? { ...lock, bootId: lock.bootId.toLowerCase() } : lock
  const verdict = compareTavrodProcessIdentity(lock.pid, recorded, {
    incarnation: () => incarnation,
    // Ignore wall-clock starts: guest clocks jump after host sleep.
    startedAtMs: () => null,
    platform: 'linux'
  })
  return verdict === 'matches' ? 'live' : verdict === 'differs' ? 'exited' : 'unverifiable'
}

async function readSlotPid(slot: TavrodSlotOptions, version: string): Promise<number | null> {
  const pidFile = joinRemotePath(slot.host, tavrodSlotDir(slot, version), TAVROD_PID_FILENAME)
  const raw = await execTavrodRemote(slot, `cat ${quotePosixShell(pidFile)} 2>/dev/null || true`)
  const pid = Number.parseInt(raw.trim(), 10)
  return Number.isSafeInteger(pid) && pid > 0 ? pid : null
}

/** The holder's slot must publish readiness for this pid, from the build installed there. */
async function proveHolderServesItsSlot(slot: TavrodSlotOptions, holder: LockHolder): Promise<void> {
  const label = `An tavrod (pid ${holder.pid}, ${holder.version}) is running in this distro but is not the recorded one`
  const dirName = remoteInstallDirName(TAVROD_INSTALL_MODEL, holder.version)
  if (!remoteInstallVersionDirRegex(TAVROD_INSTALL_MODEL).test(dirName)) {
    throw new WslTavrodUnrecordedInstanceError(`${label}, and its version is not a slot name.`)
  }
  const target = await readRemoteTavrodManagedStopTarget(slot, holder.version)
  if (target.state !== 'ready' || target.context.instance.pid !== holder.pid) {
    throw new WslTavrodUnrecordedInstanceError(
      `${label}, and it cannot be identified: ${target.state === 'refused' ? target.reason : 'its readiness names another process.'}`
    )
  }
  const identity = await resolveTavrodSlotIdentity(slot, holder.version)
  const readiness = parseTavrodReadinessWaitOutput(
    slot.host,
    await execTavrodRemote(slot, readTavrodReadinessNowCommand(slot.host, identity.remoteDir))
  )
  const verdict = evaluateTavrodActivation(
    readiness.state === 'ready' ? readiness.readiness : null,
    {
      buildHash: identity.buildHash,
      fullVersion: identity.version
    }
  )
  if (verdict.decision === 'reject') {
    throw new WslTavrodUnrecordedInstanceError(`${label}, and ${verdict.reason}`)
  }
}

function adoptedRecord(
  record: TavrodActivationRecord,
  version: string,
  now: Date
): TavrodActivationRecord {
  if (record.active === version) {
    return record
  }
  const { activeAppVersion, previousAppVersion: _previousAppVersion, ...rest } = record
  return {
    ...rest,
    active: version,
    previous: record.active ?? record.previous,
    ...(record.active && activeAppVersion ? { previousAppVersion: activeAppVersion } : {}),
    activatedAt: now.toISOString(),
    // Prelaunch snapshot belongs to another activation; rollback must not restore it.
    snapshot: null
  }
}

/** Adopt lock owners missing from record/pid file only with proof; otherwise refuse rather than launch into an occupied instance lock. */
export async function adoptUnrecordedWslTavrod(
  slot: TavrodSlotOptions,
  record: TavrodActivationRecord,
  now: () => Date = () => new Date(),
  /** This connect's snapshot of the lock; the fenced re-check below always reads the host. */
  preReadLock?: WslTavrodInstanceLockRead
): Promise<WslTavrodAdoption> {
  const holder = await readLiveLockHolder(slot, preReadLock)
  if (!holder) {
    return { outcome: 'none' }
  }
  if (
    record.active === holder.version &&
    (await readSlotPid(slot, holder.version)) === holder.pid
  ) {
    return { outcome: 'none' }
  }
  await proveHolderServesItsSlot(slot, holder)
  return withTavrodActivationLock(
    slot,
    async () => {
      const current = await readTavrodActivationRecord(slot)
      if (!sameTavrodActivationRecord(current, record)) {
        throw new WslTavrodUnrecordedInstanceError(
          'The activation record changed while an unrecorded tavrod was being adopted. Retry.'
        )
      }
      if (await readTavrodActivationTransaction(slot)) {
        throw new WslTavrodUnrecordedInstanceError(
          'An interrupted activation is pending, so an unrecorded tavrod cannot be adopted yet.'
        )
      }
      const again = await readLiveLockHolder(slot)
      if (again?.pid !== holder.pid || again.version !== holder.version) {
        throw new WslTavrodUnrecordedInstanceError(
          'The unrecorded tavrod changed while it was being adopted. Retry.'
        )
      }
      const pidFile = joinRemotePath(
        slot.host,
        tavrodSlotDir(slot, holder.version),
        TAVROD_PID_FILENAME
      )
      await execTavrodRemote(
        slot,
        `(umask 077 && printf '%s\\n' ${String(holder.pid)} > ${quotePosixShell(pidFile)})`
      )
      const next = adoptedRecord(current, holder.version, now())
      if (next !== current) {
        await writeTavrodActivationRecord(slot, next)
      }
      return {
        outcome: 'adopted' as const,
        version: holder.version,
        pid: holder.pid,
        record: next
      }
    },
    () => {
      throw new WslTavrodUnrecordedInstanceError(
        'Another Tavro is changing this distro’s server, so an unrecorded tavrod cannot be adopted now.'
      )
    }
  )
}
