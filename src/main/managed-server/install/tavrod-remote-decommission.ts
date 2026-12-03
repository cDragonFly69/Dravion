// Journal instance-bound stop under the activation fence; refuse live/unknown terminal census and deactivate only after proven exit.
import { randomUUID } from 'node:crypto'
import type { TavrodActivationRecord } from '../activation/tavrod-activation-record'
import {
  readTavrodActivationRecord,
  writeTavrodActivationRecord
} from '../activation/tavrod-activation-record-store'
import { sameTavrodActivationRecord } from '../activation/tavrod-activation-transaction'
import { writeTavrodActivationTransaction } from '../activation/tavrod-activation-transaction-store'
import { withTavrodActivationLock } from '../activation/tavrod-activation-lock'
import { tavrodActivationFenceRefusal } from '../activation/tavrod-activation-fence-hold'
import {
  committedTavrodDecommissionRecord,
  createTavrodDecommissionTransaction,
  withTavrodDecommissionProcessExited,
  withTavrodDecommissionStopDispatched
} from '../lifecycle/tavrod-decommission-transaction'
import { readRemoteTavrodManagedStopTarget } from '../lifecycle/tavrod-managed-remote-stop'
import { settleTavrodDecommissionStop } from '../lifecycle/tavrod-decommission-stop'
import type { TavrodSlotOptions } from '../activation/tavrod-recovery-slot'
import type { TavrodDecommissionResult } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-decommission'
import type { TavrodTerminalCensus } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-terminal-census'

type TavrodDecommissionOptions = TavrodSlotOptions & {
  /** Refuse if the host record changed since caller review. */
  record: TavrodActivationRecord
  /** Fresh census must prove no live or uncounted terminals. */
  census: TavrodTerminalCensus
  now?: () => Date
}

type Refusal = Extract<TavrodDecommissionResult, { outcome: 'refused' }>

function refuse(verdict: Refusal['verdict'], code: string, reason: string): Refusal {
  return { outcome: 'refused', verdict, code, reason }
}

function censusRefusal(census: TavrodTerminalCensus): Refusal | null {
  if (census.liveSessions === null) {
    return refuse(
      'unverifiable',
      'tavrod_decommission_census_unavailable',
      'The terminal daemon did not answer a session count, so decommissioning could end ' +
        'running work. Retry when the host answers.'
    )
  }
  if (census.liveSessions > 0) {
    return refuse(
      'live',
      'tavrod_decommission_terminals_running',
      `${census.liveSessions} terminal${census.liveSessions === 1 ? ' is' : 's are'} still ` +
        'running on this host. Close them before decommissioning the server.'
    )
  }
  return null
}

export async function decommissionRemoteTavrod(
  options: TavrodDecommissionOptions
): Promise<TavrodDecommissionResult> {
  const now = options.now ?? ((): Date => new Date())
  return withTavrodActivationLock(
    options,
    async (lock) => {
      const record = await readTavrodActivationRecord(options)
      if (!sameTavrodActivationRecord(record, options.record)) {
        return refuse(
          'unverifiable',
          'tavrod_decommission_record_changed',
          'The host activation record changed since it was reviewed. Refresh and try again.'
        )
      }
      const activeVersion = record.active
      if (!activeVersion) {
        return refuse(
          'unverifiable',
          'tavrod_decommission_nothing_active',
          'No tavrod version is active on this host, so there is nothing to decommission.'
        )
      }
      const census = censusRefusal(options.census)
      if (census) {
        return census
      }
      const target = await readRemoteTavrodManagedStopTarget(options, activeVersion)
      if (target.state === 'refused') {
        return refuse(target.verdict, target.code, target.reason)
      }

      let transaction = createTavrodDecommissionTransaction({
        transactionId: randomUUID(),
        recordBefore: { ...record, active: activeVersion },
        now: now()
      })
      await writeTavrodActivationTransaction(options, transaction)
      lock.retainOnError()
      const request = {
        schemaVersion: 1 as const,
        transactionId: transaction.transactionId,
        ...target.context,
        // Idle daemon retirement is best-effort; busy daemons retain their terminals.
        retireIdleDaemon: true as const
      }
      // Journal exact stop intent before dispatch so recovery can settle the same request.
      transaction = withTavrodDecommissionStopDispatched(transaction, request, now())
      await writeTavrodActivationTransaction(options, transaction)

      const settlement = await settleTavrodDecommissionStop(options, request)
      if (settlement.state === 'withdrawn') {
        return refuse(settlement.verdict, 'tavrod_decommission_stop_withdrawn', settlement.reason)
      }
      if (settlement.state === 'unsettled') {
        lock.retain()
        return refuse(settlement.verdict, 'tavrod_decommission_stop_unsettled', settlement.reason)
      }
      transaction = withTavrodDecommissionProcessExited(transaction, now())
      await writeTavrodActivationTransaction(options, transaction)
      await writeTavrodActivationRecord(options, committedTavrodDecommissionRecord(transaction))
      return {
        outcome: 'decommissioned',
        version: activeVersion,
        retirement: settlement.retirement
      }
    },
    async () => {
      const refusal = await tavrodActivationFenceRefusal(options, 'stop')
      return refuse('unverifiable', refusal.code, refusal.reason)
    }
  )
}
