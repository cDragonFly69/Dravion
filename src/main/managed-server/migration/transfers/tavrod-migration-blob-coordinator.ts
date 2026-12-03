/** Check every blob kind against destination capabilities before uploading. Resume from staged offsets and confirm lost acknowledgements by re-reading state; never assume delivery or silently omit unsupported data. */
import {
  TAVROD_MIGRATION_BLOB_CHUNK_BYTES,
  type TavrodMigrationBlobChunkRequest,
  type TavrodMigrationBlobChunkResult,
  type TavrodMigrationBlobDescriptor,
  assertTavrodMigrationBlobSet,
  findUnsupportedMigrationBlobKind,
  tavrodMigrationBlobIdentity,
  tavrodMigrationBlobKindUnsupportedBlocker,
  sameTavrodMigrationBlob
} from '../../../../shared/tavrod-migration/tavrod-migration-blob-transfer'
import type {
  TavrodMigrationCatalogState,
  TavrodMigrationManifest
} from '../../../../shared/tavrod-migration/tavrod-migration-manifest'

export type TavrodMigrationBlobSource = {
  /** Return the descriptor's exact hashed bytes at offset, up to maxBytes. */
  readChunk: (
    descriptor: TavrodMigrationBlobDescriptor,
    offset: number,
    maxBytes: number
  ) => Promise<Buffer>
}

export type TavrodMigrationBlobDestination = {
  readCapabilities: () => Promise<readonly string[]>
  readState: (manifest: TavrodMigrationManifest) => Promise<TavrodMigrationCatalogState>
  stageChunk: (request: TavrodMigrationBlobChunkRequest) => Promise<TavrodMigrationBlobChunkResult>
}

/** Serve exported bytes, refusing any descriptor they were not exported as. */
export function exportedTavrodMigrationBlobSource(
  blobs: readonly { descriptor: TavrodMigrationBlobDescriptor; bytes: Buffer }[]
): TavrodMigrationBlobSource {
  return {
    readChunk: async (descriptor, offset, maxBytes) => {
      const blob = blobs.find((entry) => sameTavrodMigrationBlob(entry.descriptor, descriptor))
      if (!blob) {
        throw new Error(`tavrod_migration_source_blob_changed:${descriptor.blobKind}`)
      }
      return blob.bytes.subarray(offset, offset + maxBytes)
    }
  }
}

type TavrodMigrationBlobTransfer = {
  source: TavrodMigrationBlobSource
  manifest: TavrodMigrationManifest
  blobs: readonly TavrodMigrationBlobDescriptor[]
  destination: TavrodMigrationBlobDestination
}

type StagedCatalogState = Extract<TavrodMigrationCatalogState, { state: 'staged' }>

export async function transferTavrodMigrationBlobs(
  transfer: TavrodMigrationBlobTransfer
): Promise<void> {
  if (transfer.blobs.length === 0) {
    return
  }
  assertTavrodMigrationBlobSet(transfer.blobs)
  const unsupported = findUnsupportedMigrationBlobKind(
    transfer.blobs,
    await transfer.destination.readCapabilities()
  )
  if (unsupported) {
    throw new Error(tavrodMigrationBlobKindUnsupportedBlocker(unsupported))
  }
  const offsets = receivedOffsets(transfer, await readStagedState(transfer))
  for (const blob of transfer.blobs) {
    let offset = offsets.get(tavrodMigrationBlobIdentity(blob)) ?? 0
    while (offset < blob.byteLength) {
      const bytes = await transfer.source.readChunk(
        blob,
        offset,
        Math.min(TAVROD_MIGRATION_BLOB_CHUNK_BYTES, blob.byteLength - offset)
      )
      if (
        bytes.length === 0 ||
        bytes.length > TAVROD_MIGRATION_BLOB_CHUNK_BYTES ||
        offset + bytes.length > blob.byteLength
      ) {
        throw new Error(`tavrod_migration_source_blob_changed:${blob.blobKind}`)
      }
      const request: TavrodMigrationBlobChunkRequest = {
        migrationId: transfer.manifest.migrationId,
        manifestSha256: transfer.manifest.manifestSha256,
        blob: { ...blob },
        offset,
        bytesBase64: bytes.toString('base64')
      }
      offset = await stageChunkWithRecovery(transfer, request, offset + bytes.length)
    }
  }
  assertAllReceived(transfer, await readStagedState(transfer))
}

async function readStagedState(transfer: TavrodMigrationBlobTransfer): Promise<StagedCatalogState> {
  const state = await transfer.destination.readState(transfer.manifest)
  if (state.state !== 'staged') {
    throw new Error('tavrod_migration_blob_catalog_not_staged')
  }
  return state
}

function receivedOffsets(
  transfer: TavrodMigrationBlobTransfer,
  state: StagedCatalogState
): Map<string, number> {
  const wanted = new Map(transfer.blobs.map((blob) => [tavrodMigrationBlobIdentity(blob), blob]))
  const offsets = new Map<string, number>()
  for (const upload of state.blobUploads ?? []) {
    const blob = wanted.get(tavrodMigrationBlobIdentity(upload))
    // A reused key with different bytes is another capture; restaging would mix them.
    if (!blob || !sameTavrodMigrationBlob(blob, upload)) {
      throw new Error(`tavrod_migration_blob_descriptor_conflict:${upload.blobKind}`)
    }
    offsets.set(tavrodMigrationBlobIdentity(upload), upload.receivedBytes)
  }
  return offsets
}

function assertAllReceived(transfer: TavrodMigrationBlobTransfer, state: StagedCatalogState): void {
  const received = receivedOffsets(transfer, state)
  for (const blob of transfer.blobs) {
    if (received.get(tavrodMigrationBlobIdentity(blob)) !== blob.byteLength) {
      throw new Error(`tavrod_migration_blob_transfer_incomplete:${blob.blobKind}`)
    }
  }
}

async function stageChunkWithRecovery(
  transfer: TavrodMigrationBlobTransfer,
  request: TavrodMigrationBlobChunkRequest,
  expectedOffset: number
): Promise<number> {
  try {
    const result = await transfer.destination.stageChunk(request)
    if (result.receivedBytes !== expectedOffset) {
      throw new Error('tavrod_migration_blob_ack_invalid')
    }
    return result.receivedBytes
  } catch (error) {
    try {
      const observed = await transfer.destination.readState(transfer.manifest)
      const received =
        observed.state === 'staged'
          ? observed.blobUploads?.find(
              (entry) =>
                tavrodMigrationBlobIdentity(entry) === tavrodMigrationBlobIdentity(request.blob)
            )?.receivedBytes
          : undefined
      if (received === expectedOffset) {
        return received
      }
    } catch {
      // Unverifiable chunks retain the original failure.
    }
    throw error
  }
}
