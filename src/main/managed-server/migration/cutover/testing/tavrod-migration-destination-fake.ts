import { vi, type Mock } from 'vitest'
import type {
  TavrodMigrationCatalogState,
  TavrodMigrationManifest
} from '../../../../../shared/tavrod-migration/tavrod-migration-manifest'
import { parseTavrodMigrationManifest } from '../../../../../shared/tavrod-migration/tavrod-migration-manifest-validation'
import { advertisedTavrodMigrationDestinationCapabilities } from '../../../../tavrod/migration/tavrod-migration-destination-capabilities'
import { assertTavrodMigrationManifestDigest } from '../../../../tavrod/migration/tavrod-migration-manifest-digest'
import type { Store } from '../../../../persistence/loading-store/store'
import type { TavrodMigrationDestinationCatalog } from '../tavrod-migration-cutover-coordinator'

type Catalog = TavrodMigrationDestinationCatalog

export type FakeTavrodMigrationDestination = { commits: number } & {
  [Method in keyof Catalog]: Mock<Catalog[Method]>
}

/** Model idempotent stage and receipt-keyed commit with separate catalog state for each migration, including later deltas. */
export function fakeTavrodMigrationDestination(): FakeTavrodMigrationDestination {
  const states = new Map<string, 'absent' | 'staged' | 'committed'>()
  const stateOf = (manifest: Pick<TavrodMigrationManifest, 'migrationId'>) =>
    states.get(manifest.migrationId) ?? 'absent'
  const view = (manifest: TavrodMigrationManifest): TavrodMigrationCatalogState => {
    const state = stateOf(manifest)
    const base = { migrationId: manifest.migrationId, manifestSha256: manifest.manifestSha256 }
    if (state === 'committed') {
      return {
        ...base,
        state,
        receipt: {
          version: 1,
          migrationId: manifest.migrationId,
          manifestSha256: manifest.manifestSha256,
          source: manifest.source,
          importedAt: '2026-10-01T00:00:00.000Z',
          repositoryIds: [],
          projectGroupIds: [],
          folderWorkspaceIds: []
        }
      }
    }
    return state === 'staged'
      ? { ...base, state, stagedAt: '2026-10-01T00:00:00.000Z', snapshotUploads: [] }
      : { ...base, state }
  }
  const destination: FakeTavrodMigrationDestination = {
    commits: 0,
    readState: vi.fn<Catalog['readState']>(async (manifest: TavrodMigrationManifest) =>
      view(manifest)
    ),
    stage: vi.fn<Catalog['stage']>(async (manifest: TavrodMigrationManifest) => {
      if (stateOf(manifest) === 'absent') {
        states.set(manifest.migrationId, 'staged')
      }
      return view(manifest)
    }),
    commit: vi.fn<Catalog['commit']>(async (manifest: TavrodMigrationManifest) => {
      if (stateOf(manifest) === 'staged') {
        states.set(manifest.migrationId, 'committed')
        destination.commits += 1
      }
      return view(manifest)
    }),
    abort: vi.fn<Catalog['abort']>(async (manifest: TavrodMigrationManifest) => {
      const aborted = stateOf(manifest) === 'staged'
      if (aborted) {
        states.set(manifest.migrationId, 'absent')
      }
      return { ...view(manifest), aborted, ...(aborted ? {} : { durableAbsent: true as const }) }
    }),
    abortByReference: vi.fn<Catalog['abortByReference']>(async (manifest) => {
      const identity = {
        migrationId: manifest.migrationId,
        manifestSha256: manifest.manifestSha256
      }
      if (stateOf(manifest) === 'committed') {
        return { ...identity, state: 'committed', aborted: false }
      }
      const aborted = stateOf(manifest) === 'staged'
      states.delete(manifest.migrationId)
      return { ...identity, state: 'absent', aborted, durableAbsent: true }
    }),
    stageChunk: vi.fn<Catalog['stageChunk']>(),
    readCapabilities: vi.fn<Catalog['readCapabilities']>(async () => []),
    stageBlobChunk: vi.fn<Catalog['stageBlobChunk']>()
  }
  return destination
}

/** A host server's real import, behind manifests sent as the RPC handler receives them. */
export function storeBackedTavrodMigrationDestination(server: Store): Catalog {
  const sent = (manifest: TavrodMigrationManifest): TavrodMigrationManifest => {
    const raw = JSON.parse(JSON.stringify(manifest))
    assertTavrodMigrationManifestDigest(raw)
    return parseTavrodMigrationManifest(raw)
  }
  return {
    readState: async (manifest) => server.getTavrodMigrationCatalogState(sent(manifest)),
    stage: async (manifest) => server.stageTavrodMigrationCatalog(sent(manifest)),
    commit: async (manifest) => server.commitStagedTavrodMigrationCatalog(sent(manifest)),
    abort: async (manifest) => {
      const result = server.abortStagedTavrodMigrationCatalog(sent(manifest))
      return result.aborted ? result : { ...result, durableAbsent: true as const }
    },
    abortByReference: async (reference) =>
      server.abortStagedTavrodMigrationCatalogByReference(reference),
    stageChunk: async (request) => server.stageTavrodMigrationSnapshotChunk(request),
    readCapabilities: async () => advertisedTavrodMigrationDestinationCapabilities(),
    stageBlobChunk: async (request) => server.stageTavrodMigrationBlobChunk(request)
  }
}
