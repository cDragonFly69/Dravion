import { createHash } from 'node:crypto'

import {
  type TavrodMigrationBlobDescriptor,
  sameTavrodMigrationBlob
} from '../../../../shared/tavrod-migration/tavrod-migration-blob-transfer'
import {
  MAX_TAVROD_MIGRATION_TERMINAL_RESTORE_HINTS_BYTES,
  TAVROD_MIGRATION_TERMINAL_RESTORE_HINTS_KEY,
  TAVROD_MIGRATION_TERMINAL_RESTORE_HINTS_VERSION,
  parseTavrodMigrationTerminalRestoreHintsDocument,
  type TavrodMigrationTerminalRestoreHint
} from '../../../../shared/tavrod-migration/tavrod-migration-terminal-restore-hints'
import type { TavrodMigrationBlobSource } from '../../../managed-server/migration/transfers/tavrod-migration-blob-coordinator'

export type WslMoveRestoreHintsBlob = {
  descriptor: TavrodMigrationBlobDescriptor
  bytes: Buffer
  source: TavrodMigrationBlobSource
}

/** Omit the blob when there are no hints. */
export function buildWslMoveRestoreHintsBlob(
  hints: readonly TavrodMigrationTerminalRestoreHint[]
): WslMoveRestoreHintsBlob | null {
  if (hints.length === 0) {
    return null
  }
  // Validate before staging so malformed hints fail while the source still owns the move.
  const document = parseTavrodMigrationTerminalRestoreHintsDocument({
    version: TAVROD_MIGRATION_TERMINAL_RESTORE_HINTS_VERSION,
    hints: hints.map((hint) => ({ paneKey: hint.paneKey, cwd: hint.cwd }))
  })
  const bytes = Buffer.from(JSON.stringify(document), 'utf8')
  if (bytes.length > MAX_TAVROD_MIGRATION_TERMINAL_RESTORE_HINTS_BYTES) {
    throw new Error('tavrod_migration_terminal_restore_hints_too_large')
  }
  const descriptor: TavrodMigrationBlobDescriptor = {
    blobKind: 'terminal-restore-hints',
    key: TAVROD_MIGRATION_TERMINAL_RESTORE_HINTS_KEY,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    byteLength: bytes.length
  }
  return {
    descriptor,
    bytes,
    source: {
      readChunk: async (requested, offset, maxBytes) => {
        if (!sameTavrodMigrationBlob(requested, descriptor)) {
          throw new Error(`tavrod_migration_source_blob_changed:${requested.blobKind}`)
        }
        return bytes.subarray(offset, offset + maxBytes)
      }
    }
  }
}
