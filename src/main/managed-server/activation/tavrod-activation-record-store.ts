// Unreadable activation records must fail closed; treating them as absent could overwrite a live install and its rollback target.
import type { TavrodHostTransport } from '../install/tavrod-host-transport'
import { RELAY_REMOTE_DIR } from '../install/remote-install-root'
import {
  TAVROD_ACTIVATION_FILENAME,
  emptyTavrodActivationRecord,
  parseTavrodActivationRecord,
  serializeTavrodActivationRecord,
  type TavrodActivationReadResult,
  type TavrodActivationRecord
} from './tavrod-activation-record'
import { joinRemotePath, type RemoteHostPlatform } from '../../ssh/remote-host/ssh-remote-platform'
import {
  readBoundedTavrodRemoteRecord,
  writeAtomicTavrodRemoteRecord
} from '../install/tavrod-remote-record-file'

const TAVROD_ACTIVATION_RECORD_MAX_BYTES = 64 * 1024

type ActivationRecordTarget = {
  conn: TavrodHostTransport
  host: RemoteHostPlatform
  remoteHome: string
  signal?: AbortSignal
}

export function tavrodActivationPath(host: RemoteHostPlatform, remoteHome: string): string {
  return joinRemotePath(host, remoteHome, RELAY_REMOTE_DIR, TAVROD_ACTIVATION_FILENAME)
}

async function readActivationRecordState(
  options: ActivationRecordTarget
): Promise<TavrodActivationReadResult> {
  const read = await readBoundedTavrodRemoteRecord(
    options,
    tavrodActivationPath(options.host, options.remoteHome),
    TAVROD_ACTIVATION_RECORD_MAX_BYTES
  )
  return read.state === 'absent' ? read : parseTavrodActivationRecord(read.raw)
}

export async function readTavrodActivationRecord(
  options: ActivationRecordTarget
): Promise<TavrodActivationRecord> {
  const parsed = await readActivationRecordState(options)
  if (parsed.state === 'ok') {
    return parsed.record
  }
  if (parsed.state === 'unreadable') {
    throw new Error(`Cannot read this host's tavrod activation record: ${parsed.reason}`)
  }
  return emptyTavrodActivationRecord()
}

/** Refuse replacement of unreadable records, including schemas written by newer clients. */
export async function writeTavrodActivationRecord(
  options: ActivationRecordTarget,
  record: TavrodActivationRecord
): Promise<void> {
  const existing = await readActivationRecordState(options)
  if (existing.state === 'unreadable') {
    throw new Error(`Refusing to overwrite this host's tavrod activation record: ${existing.reason}`)
  }
  await writeAtomicTavrodRemoteRecord(
    options,
    tavrodActivationPath(options.host, options.remoteHome),
    serializeTavrodActivationRecord(record)
  )
}
