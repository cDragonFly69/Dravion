import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { TavrodMigrationManifest } from '../../../../shared/tavrod-migration/tavrod-migration-manifest'
import {
  decodeTavrodMigrationSnapshotChunk,
  type TavrodMigrationSnapshotChunkRequest,
  type TavrodMigrationSnapshotChunkResult,
  type TavrodMigrationSnapshotUploadState,
  type TavrodMigrationTerminalScrollbackSnapshot
} from '../../../../shared/tavrod-migration/tavrod-migration-scrollback'
import { syncDirectoryDurablySync } from '../../../filesystem/durable-file-write'
import {
  getTerminalScrollbackSnapshotPath,
  getTerminalScrollbackSnapshotRoot,
  type TerminalScrollbackSnapshotStorage
} from '../../../pty/scrollback/terminal-scrollback-snapshots'
import {
  appendTavrodMigrationStagedChunk,
  ensureTavrodMigrationDirectory,
  inspectTavrodMigrationFinalFile,
  linkTavrodMigrationStagedFile,
  tavrodMigrationFileMatches,
  tavrodMigrationStagedFileSize,
  tavrodMigrationStagingDirectory,
  pruneTavrodMigrationStagingDirectories,
  removeTavrodMigrationStagingDirectory,
  requireStagedTavrodMigrationManifest
} from '../blob-transfer/tavrod-migration-staged-file'

/** Only the staged manifest's snapshots may receive chunks; retried ranges must match. */
export function stageTavrodMigrationSnapshotChunk(args: {
  stagedManifest: TavrodMigrationManifest | null
  storage: TerminalScrollbackSnapshotStorage
  request: TavrodMigrationSnapshotChunkRequest
}): TavrodMigrationSnapshotChunkResult {
  const manifest = requireStagedTavrodMigrationManifest(
    args.stagedManifest,
    args.request,
    'tavrod_migration_snapshot_catalog_not_staged'
  )
  const descriptor = requireDescriptor(manifest, args.request.ref)
  const bytes = decodeTavrodMigrationSnapshotChunk(args.request.bytesBase64)
  ensureTavrodMigrationDirectory(stagingDirectory(args.storage, manifest))
  const acknowledgedOffset = appendTavrodMigrationStagedChunk({
    channel: 'snapshot',
    path: stagedSnapshotPath(args.storage, manifest, descriptor),
    offset: args.request.offset,
    bytes,
    byteLength: descriptor.byteLength
  })
  return {
    migrationId: args.request.migrationId,
    manifestSha256: args.request.manifestSha256,
    ref: args.request.ref,
    acknowledgedOffset
  }
}

export function inspectTavrodMigrationSnapshotUploads(
  manifest: TavrodMigrationManifest,
  storage: TerminalScrollbackSnapshotStorage
): TavrodMigrationSnapshotUploadState[] | undefined {
  const snapshots = manifest.payload.dormantState?.terminalScrollbackSnapshots ?? []
  if (snapshots.length === 0) {
    return undefined
  }
  return snapshots.map((descriptor) => ({
    ...descriptor,
    receivedBytes:
      inspectFinalSnapshot(storage, descriptor) === 'matching'
        ? descriptor.byteLength
        : tavrodMigrationStagedFileSize(
            stagedSnapshotPath(storage, manifest, descriptor),
            descriptor.byteLength
          )
  }))
}

export function assertTavrodMigrationSnapshotsReady(
  manifest: TavrodMigrationManifest,
  storage: TerminalScrollbackSnapshotStorage
): void {
  for (const upload of inspectTavrodMigrationSnapshotUploads(manifest, storage) ?? []) {
    const finalStatus = inspectFinalSnapshot(storage, upload)
    if (finalStatus === 'conflict') {
      throw new Error(`tavrod_migration_snapshot_destination_conflict:${upload.ref}`)
    }
    if (upload.receivedBytes !== upload.byteLength) {
      throw new Error(`tavrod_migration_snapshot_incomplete:${upload.ref}`)
    }
    const path =
      finalStatus === 'matching'
        ? getTerminalScrollbackSnapshotPath(upload.ref, storage)
        : stagedSnapshotPath(storage, manifest, upload)
    if (!path || !tavrodMigrationFileMatches(path, upload)) {
      throw new Error(`tavrod_migration_snapshot_digest_mismatch:${upload.ref}`)
    }
  }
}

export function commitTavrodMigrationSnapshots(
  manifest: TavrodMigrationManifest,
  storage: TerminalScrollbackSnapshotStorage
): void {
  const snapshots = manifest.payload.dormantState?.terminalScrollbackSnapshots ?? []
  assertTavrodMigrationSnapshotsReady(manifest, storage)
  const root = getTerminalScrollbackSnapshotRoot(storage)
  mkdirSync(root, { recursive: true, mode: 0o700 })
  for (const descriptor of snapshots) {
    const finalPath = getTerminalScrollbackSnapshotPath(descriptor.ref, storage)
    if (!finalPath) {
      throw new Error('tavrod_migration_snapshot_ref_invalid')
    }
    linkTavrodMigrationStagedFile({
      stagedPath: stagedSnapshotPath(storage, manifest, descriptor),
      finalPath,
      expected: descriptor,
      conflictError: `tavrod_migration_snapshot_destination_conflict:${descriptor.ref}`
    })
  }
  syncDirectoryDurablySync(root)
  removeTavrodMigrationStagingDirectory(root, manifest)
}

export function abortTavrodMigrationSnapshots(
  manifest: TavrodMigrationManifest,
  storage: TerminalScrollbackSnapshotStorage
): void {
  removeTavrodMigrationStagingDirectory(getTerminalScrollbackSnapshotRoot(storage), manifest)
}

export function pruneTavrodMigrationSnapshotStaging(
  stagedManifests: readonly TavrodMigrationManifest[],
  storage: TerminalScrollbackSnapshotStorage
): void {
  pruneTavrodMigrationStagingDirectories(getTerminalScrollbackSnapshotRoot(storage), stagedManifests)
}

function requireDescriptor(
  manifest: TavrodMigrationManifest,
  ref: string
): TavrodMigrationTerminalScrollbackSnapshot {
  const descriptor = manifest.payload.dormantState?.terminalScrollbackSnapshots?.find(
    (entry) => entry.ref === ref
  )
  if (!descriptor) {
    throw new Error('tavrod_migration_snapshot_unknown')
  }
  return descriptor
}

function inspectFinalSnapshot(
  storage: TerminalScrollbackSnapshotStorage,
  descriptor: TavrodMigrationTerminalScrollbackSnapshot
): 'absent' | 'matching' | 'conflict' {
  return inspectTavrodMigrationFinalFile(
    getTerminalScrollbackSnapshotPath(descriptor.ref, storage),
    descriptor
  )
}

function stagingDirectory(
  storage: TerminalScrollbackSnapshotStorage,
  manifest: TavrodMigrationManifest
): string {
  return tavrodMigrationStagingDirectory(getTerminalScrollbackSnapshotRoot(storage), manifest)
}

function stagedSnapshotPath(
  storage: TerminalScrollbackSnapshotStorage,
  manifest: TavrodMigrationManifest,
  descriptor: TavrodMigrationTerminalScrollbackSnapshot
): string {
  return join(stagingDirectory(storage, manifest), `${descriptor.ref}.${descriptor.sha256}.part`)
}
