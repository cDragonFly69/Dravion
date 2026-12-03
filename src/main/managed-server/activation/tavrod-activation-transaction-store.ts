import {
  tavrodActivationTransactionPath,
  parseTavrodActivationTransaction,
  serializeTavrodActivationTransaction,
  type TavrodActivationTransaction
} from './tavrod-activation-transaction'
import {
  readBoundedTavrodRemoteRecord,
  writeAtomicTavrodRemoteRecord
} from '../install/tavrod-remote-record-file'
import type { TavrodRemoteExecTarget } from '../install/tavrod-remote-runtime-control'
import { currentTavrodFence } from './tavrod-activation-fence-scope'

const TAVROD_ACTIVATION_TRANSACTION_MAX_BYTES = 64 * 1024

type TavrodActivationTransactionStoreOptions = TavrodRemoteExecTarget & { remoteHome: string }

/** Only verified absence returns null; unreadable journals retain the fence. */
export async function readTavrodActivationTransaction(
  options: TavrodActivationTransactionStoreOptions
): Promise<TavrodActivationTransaction | null> {
  const read = await readBoundedTavrodRemoteRecord(
    options,
    tavrodActivationTransactionPath(options.host, options.remoteHome),
    TAVROD_ACTIVATION_TRANSACTION_MAX_BYTES
  )
  const parsed = parseTavrodActivationTransaction(read.state === 'present' ? read.raw : null)
  if (parsed.state === 'unreadable') {
    throw new Error(`Cannot read this host's tavrod activation transaction: ${parsed.reason}`)
  }
  return parsed.state === 'ok' ? parsed.transaction : null
}

/** Stamp each write with its fence generation so release cannot delete another holder's journal. */
export function writeTavrodActivationTransaction(
  options: TavrodActivationTransactionStoreOptions,
  transaction: TavrodActivationTransaction
): Promise<void> {
  const fenceToken = currentTavrodFence()?.token
  return writeAtomicTavrodRemoteRecord(
    options,
    tavrodActivationTransactionPath(options.host, options.remoteHome),
    serializeTavrodActivationTransaction(fenceToken ? { ...transaction, fenceToken } : transaction)
  )
}
