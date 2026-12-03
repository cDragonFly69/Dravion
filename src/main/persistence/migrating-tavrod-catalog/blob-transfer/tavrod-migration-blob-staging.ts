// The manifest omits blobs; descriptor filenames make staged uploads resumable after restart.
import { readFileSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import {
  TAVROD_MIGRATION_BLOB_KINDS,
  assertTavrodMigrationBlobSet,
  decodeTavrodMigrationBlobChunk,
  tavrodMigrationBlobIdentity,
  parseTavrodMigrationBlobDescriptor,
  sameTavrodMigrationBlob,
  type TavrodMigrationBlobChunkRequest,
  type TavrodMigrationBlobChunkResult,
  type TavrodMigrationBlobDescriptor,
  type TavrodMigrationBlobKind,
  type TavrodMigrationBlobUploadState
} from '../../../../shared/tavrod-migration/tavrod-migration-blob-transfer'
import type { TavrodMigrationManifest } from '../../../../shared/tavrod-migration/tavrod-migration-manifest'
import { syncDirectoryDurablySync } from '../../../filesystem/durable-file-write'
import {
  appendTavrodMigrationStagedChunk,
  ensureTavrodMigrationDirectory,
  inspectTavrodMigrationFinalFile,
  linkTavrodMigrationStagedFile,
  tavrodMigrationFileMatches,
  tavrodMigrationStagedFileSize,
  tavrodMigrationStagingDirectory,
  tavrodMigrationStagingKey,
  pruneTavrodMigrationKeyedDirectories,
  pruneTavrodMigrationStagingDirectories,
  removeTavrodMigrationStagingDirectory,
  requireStagedTavrodMigrationManifest,
  type TavrodMigrationRequestIdentity
} from './tavrod-migration-staged-file'

const RECEIVED_DIRECTORY = 'received'
const STAGED_BLOB_NAME = /^([^.]+)\.([a-f0-9]{64})\.([1-9][0-9]*)\.part$/

type TavrodMigrationBlobName = Pick<TavrodMigrationBlobDescriptor, 'blobKind' | 'key'>

type ReceivedBlobPathResolver = (
  root: string,
  manifest: TavrodMigrationRequestIdentity,
  descriptor: TavrodMigrationBlobName
) => string

const receivedDirectoryPath: ReceivedBlobPathResolver = (root, manifest, descriptor) =>
  join(receivedBlobsDirectory(root, manifest), descriptor.blobKind, descriptor.key)

const RECEIVED_BLOB_DESTINATIONS: Record<TavrodMigrationBlobKind, ReceivedBlobPathResolver> = {
  'terminal-restore-hints': receivedDirectoryPath,
  'shell-history': receivedDirectoryPath,
  'agent-session-records': receivedDirectoryPath,
  'terminal-history': receivedDirectoryPath,
  'automation-run-history': receivedDirectoryPath
}

export function getTavrodMigrationReceivedBlobPath(
  root: string,
  manifest: TavrodMigrationRequestIdentity,
  descriptor: TavrodMigrationBlobName
): string {
  return RECEIVED_BLOB_DESTINATIONS[descriptor.blobKind](root, manifest, descriptor)
}

export function listTavrodMigrationReceivedBlobNames(
  root: string,
  manifest: TavrodMigrationRequestIdentity,
  blobKind: TavrodMigrationBlobKind
): string[] {
  return readDirectory(join(receivedBlobsDirectory(root, manifest), blobKind))
}

export type TavrodMigrationBlobChunkStaging = {
  stagedManifest: TavrodMigrationManifest | null
  root: string
  request: TavrodMigrationBlobChunkRequest
}

export function stageTavrodMigrationBlobChunk(
  args: TavrodMigrationBlobChunkStaging
): TavrodMigrationBlobChunkResult {
  const manifest = requireStagedTavrodMigrationManifest(
    args.stagedManifest,
    args.request,
    'tavrod_migration_blob_catalog_not_staged'
  )
  const descriptor = parseTavrodMigrationBlobDescriptor(args.request.blob)
  const bytes = decodeTavrodMigrationBlobChunk(args.request.bytesBase64)
  const staged = stagedBlobDescriptors(args.root, manifest)
  const existing = staged.find(
    (entry) => tavrodMigrationBlobIdentity(entry) === tavrodMigrationBlobIdentity(descriptor)
  )
  if (existing && !sameTavrodMigrationBlob(existing, descriptor)) {
    // Replacing staged bytes requires abort and restage.
    throw new Error(`tavrod_migration_blob_descriptor_conflict:${descriptor.blobKind}`)
  }
  if (!existing) {
    assertTavrodMigrationBlobSet([...staged, descriptor])
  }
  const path = stagedBlobPath(args.root, manifest, descriptor)
  ensureTavrodMigrationDirectory(dirname(path))
  const receivedBytes = appendTavrodMigrationStagedChunk({
    channel: 'blob',
    path,
    offset: args.request.offset,
    bytes,
    byteLength: descriptor.byteLength
  })
  return {
    migrationId: args.request.migrationId,
    manifestSha256: args.request.manifestSha256,
    blobKind: descriptor.blobKind,
    key: descriptor.key,
    receivedBytes
  }
}

export function inspectTavrodMigrationBlobUploads(
  manifest: TavrodMigrationManifest,
  root: string
): TavrodMigrationBlobUploadState[] | undefined {
  const uploads = stagedBlobDescriptors(root, manifest).map((descriptor) => ({
    ...descriptor,
    receivedBytes:
      inspectReceivedBlob(root, manifest, descriptor) === 'matching'
        ? descriptor.byteLength
        : tavrodMigrationStagedFileSize(
            stagedBlobPath(root, manifest, descriptor),
            descriptor.byteLength
          )
  }))
  return uploads.length > 0 ? uploads : undefined
}

export function assertTavrodMigrationBlobsReady(
  manifest: TavrodMigrationManifest,
  root: string
): void {
  for (const upload of inspectTavrodMigrationBlobUploads(manifest, root) ?? []) {
    const label = `${upload.blobKind}:${upload.key}`
    const finalStatus = inspectReceivedBlob(root, manifest, upload)
    if (finalStatus === 'conflict') {
      throw new Error(`tavrod_migration_blob_destination_conflict:${label}`)
    }
    if (upload.receivedBytes !== upload.byteLength) {
      throw new Error(`tavrod_migration_blob_incomplete:${label}`)
    }
    if (
      finalStatus !== 'matching' &&
      !tavrodMigrationFileMatches(stagedBlobPath(root, manifest, upload), upload)
    ) {
      throw new Error(`tavrod_migration_blob_digest_mismatch:${label}`)
    }
  }
}

/** Verified staged files; call after assertTavrodMigrationBlobsReady in the same synchronous turn. */
export function stagedTavrodMigrationBlobFiles(
  manifest: TavrodMigrationManifest,
  root: string
): { descriptor: TavrodMigrationBlobDescriptor; path: string }[] {
  return stagedBlobDescriptors(root, manifest).map((descriptor) => ({
    descriptor,
    path: stagedBlobPath(root, manifest, descriptor)
  }))
}

/** A blob's verified bytes, staged or already moved to received by an earlier commit attempt. */
export function readTavrodMigrationBlob(
  manifest: TavrodMigrationManifest,
  root: string,
  descriptor: TavrodMigrationBlobDescriptor
): Buffer {
  for (const path of [
    stagedBlobPath(root, manifest, descriptor),
    getTavrodMigrationReceivedBlobPath(root, manifest, descriptor)
  ]) {
    if (tavrodMigrationFileMatches(path, descriptor)) {
      return readFileSync(path)
    }
  }
  throw new Error(`tavrod_migration_blob_incomplete:${descriptor.blobKind}:${descriptor.key}`)
}

/** Reject missing or extra blobs, including leftovers from another capture. */
export function assertTavrodMigrationBlobSetMatches(
  manifest: TavrodMigrationManifest,
  root: string,
  expected: readonly TavrodMigrationBlobDescriptor[]
): void {
  assertTavrodMigrationBlobSet(expected)
  const wanted = new Map(expected.map((entry) => [tavrodMigrationBlobIdentity(entry), entry]))
  const staged = stagedBlobDescriptors(root, manifest)
  const stagedIds = new Set(staged.map(tavrodMigrationBlobIdentity))
  for (const descriptor of staged) {
    const match = wanted.get(tavrodMigrationBlobIdentity(descriptor))
    if (!match || !sameTavrodMigrationBlob(match, descriptor)) {
      throw blobSetMismatch(descriptor)
    }
  }
  for (const identity of receivedBlobIdentities(root, manifest)) {
    if (!wanted.has(identity)) {
      throw new Error('tavrod_migration_blob_set_mismatch')
    }
  }
  for (const descriptor of expected) {
    // Previous commit attempts may have moved these bytes to received.
    if (
      !stagedIds.has(tavrodMigrationBlobIdentity(descriptor)) &&
      inspectReceivedBlob(root, manifest, descriptor) !== 'matching'
    ) {
      throw blobSetMismatch(descriptor)
    }
  }
}

/** Call assertTavrodMigrationBlobsReady in the same synchronous turn so no chunk can change verified bytes. */
export function commitTavrodMigrationBlobs(manifest: TavrodMigrationManifest, root: string): void {
  const directories = new Set<string>()
  for (const descriptor of stagedBlobDescriptors(root, manifest)) {
    const finalPath = getTavrodMigrationReceivedBlobPath(root, manifest, descriptor)
    ensureTavrodMigrationDirectory(dirname(finalPath))
    linkTavrodMigrationStagedFile({
      stagedPath: stagedBlobPath(root, manifest, descriptor),
      finalPath,
      expected: descriptor,
      conflictError: `tavrod_migration_blob_destination_conflict:${descriptor.blobKind}:${descriptor.key}`
    })
    directories.add(dirname(finalPath))
  }
  for (const directory of directories) {
    syncDirectoryDurablySync(directory)
  }
  removeTavrodMigrationStagingDirectory(root, manifest)
}

/** Also remove blobs moved by a commit that never landed. */
export function abortTavrodMigrationBlobs(manifest: TavrodMigrationManifest, root: string): void {
  removeTavrodMigrationStagingDirectory(root, manifest)
  rmSync(receivedBlobsDirectory(root, manifest), { recursive: true, force: true })
}

export function pruneTavrodMigrationBlobStaging(
  stagedManifests: readonly TavrodMigrationManifest[],
  committedMigrations: readonly TavrodMigrationRequestIdentity[],
  root: string
): void {
  pruneTavrodMigrationStagingDirectories(root, stagedManifests)
  pruneTavrodMigrationKeyedDirectories(join(root, RECEIVED_DIRECTORY), [
    ...stagedManifests,
    ...committedMigrations
  ])
}

function blobSetMismatch(descriptor: TavrodMigrationBlobDescriptor): Error {
  return new Error(`tavrod_migration_blob_set_mismatch:${descriptor.blobKind}:${descriptor.key}`)
}

function receivedBlobIdentities(root: string, manifest: TavrodMigrationManifest): string[] {
  const received = receivedBlobsDirectory(root, manifest)
  return TAVROD_MIGRATION_BLOB_KINDS.flatMap((blobKind) =>
    readDirectory(join(received, blobKind)).map((key) =>
      tavrodMigrationBlobIdentity({ blobKind, key })
    )
  )
}

function stagedBlobDescriptors(
  root: string,
  manifest: TavrodMigrationManifest
): TavrodMigrationBlobDescriptor[] {
  const staging = tavrodMigrationStagingDirectory(root, manifest)
  const descriptors: TavrodMigrationBlobDescriptor[] = []
  for (const blobKind of TAVROD_MIGRATION_BLOB_KINDS) {
    for (const name of readDirectory(join(staging, blobKind))) {
      const match = STAGED_BLOB_NAME.exec(name)
      if (!match) {
        continue
      }
      try {
        descriptors.push(
          parseTavrodMigrationBlobDescriptor({
            blobKind,
            key: match[1],
            sha256: match[2],
            byteLength: Number(match[3])
          })
        )
      } catch {
        // Foreign names cannot belong to the staged set.
      }
    }
  }
  return descriptors
}

function readDirectory(path: string): string[] {
  try {
    return readdirSync(path).sort()
  } catch {
    return []
  }
}

function inspectReceivedBlob(
  root: string,
  manifest: TavrodMigrationManifest,
  descriptor: TavrodMigrationBlobDescriptor
): 'absent' | 'matching' | 'conflict' {
  return inspectTavrodMigrationFinalFile(
    getTavrodMigrationReceivedBlobPath(root, manifest, descriptor),
    descriptor
  )
}

function receivedBlobsDirectory(root: string, manifest: TavrodMigrationRequestIdentity): string {
  return join(root, RECEIVED_DIRECTORY, tavrodMigrationStagingKey(manifest))
}

function stagedBlobPath(
  root: string,
  manifest: TavrodMigrationManifest,
  descriptor: TavrodMigrationBlobDescriptor
): string {
  return join(
    tavrodMigrationStagingDirectory(root, manifest),
    descriptor.blobKind,
    `${descriptor.key}.${descriptor.sha256}.${descriptor.byteLength}.part`
  )
}
