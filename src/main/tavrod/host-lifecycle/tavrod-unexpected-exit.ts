import { uptime } from 'node:os'
import type { TavrodUnexpectedExit } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-unexpected-exit'
import type { TavrodLockRecord } from '../instance-lock/tavrod-instance-lock-record'

/** A reclaimed tavrod lock from this boot means that run died; without boot evidence a reboot cannot be ruled out. */
export function reclaimedUnexpectedExit(
  holder: TavrodLockRecord,
  self: Pick<TavrodLockRecord, 'bootId'>,
  // Linux reads the kernel boot time; elsewhere the OS uptime gives it.
  bootStartedAtMs: number = Date.now() - uptime() * 1000
): TavrodUnexpectedExit | null {
  const sameBoot =
    holder.bootId && self.bootId
      ? holder.bootId === self.bootId
      : Date.parse(holder.acquiredAt) >= bootStartedAtMs
  return holder.role !== 'desktop' && sameBoot
    ? { pid: holder.pid, version: holder.version, acquiredAt: holder.acquiredAt }
    : null
}

let previousUnexpectedExit: TavrodUnexpectedExit | null = null
let runFailed = false

/** A fatal stop keeps the instance lock, so the next start reports this run as unexpected. */
export function markTavrodRunFailed(): void {
  runFailed = true
}

export function tavrodRunFailed(): boolean {
  return runFailed
}

/** Set once from the startup lock acquisition, before readiness publishes health. */
export function recordTavrodPreviousUnexpectedExit(exit: TavrodUnexpectedExit | null): void {
  previousUnexpectedExit = exit
}

export function tavrodPreviousUnexpectedExit(): TavrodUnexpectedExit | null {
  return previousUnexpectedExit
}
