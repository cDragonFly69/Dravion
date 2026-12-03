import { parseTavrodMigrationSnapshotChunkResult } from '../../../../shared/tavrod-migration/tavrod-migration-scrollback'
import type {
  TavrodMigrationSnapshotChunkRequest,
  TavrodMigrationSnapshotChunkResult
} from '../../../../shared/tavrod-migration/tavrod-migration-scrollback'

import {
  findUnsupportedMigrationBlobKind,
  tavrodMigrationBlobKindUnsupportedBlocker,
  parseTavrodMigrationBlobChunkResult
} from '../../../../shared/tavrod-migration/tavrod-migration-blob-transfer'

import type {
  TavrodMigrationBlobChunkRequest,
  TavrodMigrationBlobChunkResult
} from '../../../../shared/tavrod-migration/tavrod-migration-blob-transfer'

import { parsePairingCode } from '../../../../shared/remote-runtime/pairing/pairing'
import type { CatalogRequestOptions } from '../catalog/tavrod-migration-request'
import { sendSupportedMigrationRequest } from '../catalog/tavrod-migration-request'

export async function stageRemoteTavrodMigrationSnapshotChunk(
  pairingCode: string,
  request: TavrodMigrationSnapshotChunkRequest,
  options: CatalogRequestOptions = {}
): Promise<TavrodMigrationSnapshotChunkResult> {
  const pairing = parsePairingCode(pairingCode)
  if (!pairing) {
    throw new Error('tavrod_migration_pairing_code_invalid')
  }
  const response = await sendSupportedMigrationRequest(
    pairing,
    'tavrod.migration.stageSnapshotChunk',
    request,
    options
  )
  if (!response.ok) {
    throw new Error(`tavrod_migration_snapshot_failed:${response.error.message}`)
  }
  return parseTavrodMigrationSnapshotChunkResult(response.result, request)
}

export async function stageRemoteTavrodMigrationBlobChunk(
  pairingCode: string,
  request: TavrodMigrationBlobChunkRequest,
  options: CatalogRequestOptions = {}
): Promise<TavrodMigrationBlobChunkResult> {
  const pairing = parsePairingCode(pairingCode)
  if (!pairing) {
    throw new Error('tavrod_migration_pairing_code_invalid')
  }
  const response = await sendSupportedMigrationRequest(
    pairing,
    'tavrod.migration.stageBlobChunk',
    request,
    options,
    false,
    null,
    // Recheck every request so a downgraded destination cannot stage an unsupported blob kind.
    (capabilities) => {
      const unsupported = findUnsupportedMigrationBlobKind([request.blob], capabilities)
      if (unsupported) {
        throw new Error(tavrodMigrationBlobKindUnsupportedBlocker(unsupported))
      }
    }
  )
  if (!response.ok) {
    throw new Error(`tavrod_migration_blob_failed:${response.error.message}`)
  }
  return parseTavrodMigrationBlobChunkResult(response.result, request)
}
