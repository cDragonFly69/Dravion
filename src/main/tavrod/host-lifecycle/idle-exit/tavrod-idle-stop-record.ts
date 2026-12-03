// Consume clean idle-stop evidence once; discard failed stops so later crashes cannot inherit it.
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { readNodeFileSyncWithinLimit } from '../../../../shared/file-content/node-bounded-file-reader'
import { writeDurableSecureJsonFile } from '../../../../shared/secure-storage/secure-file'
import {
  TAVROD_IDLE_STOP_RECORD_FILENAME,
  TavrodIdleStopRecordSchema,
  type TavrodIdleStopRecord
} from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-idle-exit'
import type { TavrodIdleExitEvidence } from './tavrod-idle-exit-monitor'
import { hasErrorCode } from '../../../daemon/endpoint/identity/daemon-process-inspection'

const RECORD_MAX_BYTES = 16 * 1024

export function tavrodIdleStopRecordPath(userDataPath: string): string {
  return join(userDataPath, TAVROD_IDLE_STOP_RECORD_FILENAME)
}

export function writeTavrodIdleStopRecord(
  userDataPath: string,
  evidence: TavrodIdleExitEvidence,
  version: string
): void {
  const record: TavrodIdleStopRecord = {
    schemaVersion: 1,
    kind: 'tavrod_idle_stop',
    pid: process.pid,
    version,
    quietSince: new Date(evidence.quietSince).toISOString(),
    stoppedAt: new Date(evidence.stoppedAt).toISOString(),
    idleTimeoutMs: evidence.timeoutMs
  }
  if (!writeDurableSecureJsonFile(tavrodIdleStopRecordPath(userDataPath), record)) {
    throw new Error('tavrod_idle_stop_record_permissions_unconfirmed')
  }
}

export function consumeTavrodIdleStopRecord(userDataPath: string): TavrodIdleStopRecord | null {
  const path = tavrodIdleStopRecordPath(userDataPath)
  let record: TavrodIdleStopRecord | null = null
  try {
    const raw = readNodeFileSyncWithinLimit(path, RECORD_MAX_BYTES).buffer.toString('utf8')
    record = TavrodIdleStopRecordSchema.parse(JSON.parse(raw))
  } catch (error) {
    if (hasErrorCode(error, 'ENOENT')) {
      return null
    }
    console.error('[tavrod] ignoring an unreadable idle-stop record:', error)
  }
  rmSync(path, { force: true })
  return record
}

export function discardTavrodIdleStopRecord(userDataPath: string): void {
  rmSync(tavrodIdleStopRecordPath(userDataPath), { force: true })
}
