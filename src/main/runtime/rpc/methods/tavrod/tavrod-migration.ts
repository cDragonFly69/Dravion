import type { z } from 'zod'
import {
  TavrodMigrationCatalogParams,
  TavrodMigrationCatalogReferenceParams,
  TavrodMigrationCommitCatalogParams
} from '../../../../../shared/rpc-contract/host-management/tavrod-migration-params'
import { parseTavrodMigrationManifest } from '../../../../../shared/tavrod-migration/tavrod-migration-manifest-validation'
import { TavrodMigrationSnapshotChunkRequestSchema } from '../../../../../shared/tavrod-migration/tavrod-migration-scrollback'
import { TavrodMigrationBlobChunkRequestSchema } from '../../../../../shared/tavrod-migration/tavrod-migration-blob-transfer'
import { assertTavrodMigrationManifestDigest } from '../../../../tavrod/migration/tavrod-migration-manifest-digest'
import { assertTavrodMigrationSourceServedHere } from '../../../../tavrod/migration/tavrod-migration-wsl-destination'
import { defineMethod, type RpcContext } from '../../core'

export const TAVROD_MIGRATION_METHODS = [
  defineMethod({
    name: 'tavrod.migration.stageCatalog',
    permission: 'host-admin',
    params: TavrodMigrationCatalogParams,
    handler: async (params, context) => {
      requireMigrationRuntimeClient(context)
      return context.runtime.stageTavrodMigrationCatalog(migrationManifest(params), {
        signal: context.signal
      })
    }
  }),
  defineMethod({
    name: 'tavrod.migration.commitCatalog',
    permission: 'host-admin',
    params: TavrodMigrationCommitCatalogParams,
    handler: async (params, context) => {
      requireMigrationRuntimeClient(context)
      return context.runtime.commitStagedTavrodMigrationCatalog(migrationManifest(params), {
        signal: context.signal,
        ...(params.expectedBlobs ? { expectedBlobs: params.expectedBlobs } : {})
      })
    }
  }),
  defineMethod({
    name: 'tavrod.migration.stageSnapshotChunk',
    permission: 'host-admin',
    params: TavrodMigrationSnapshotChunkRequestSchema,
    handler: async (params, context) => {
      requireMigrationRuntimeClient(context)
      return context.runtime.stageTavrodMigrationSnapshotChunk(params)
    }
  }),
  // A separate method, not a field on stageSnapshotChunk: an older host would strip the field and
  // stage the bytes as a snapshot.
  defineMethod({
    name: 'tavrod.migration.stageBlobChunk',
    permission: 'host-admin',
    params: TavrodMigrationBlobChunkRequestSchema,
    handler: async (params, context) => {
      requireMigrationRuntimeClient(context)
      return context.runtime.stageTavrodMigrationBlobChunk(params)
    }
  }),
  defineMethod({
    name: 'tavrod.migration.abortCatalog',
    permission: 'host-admin',
    params: TavrodMigrationCatalogParams,
    handler: async (params, context) => {
      requireMigrationRuntimeClient(context)
      return context.runtime.abortStagedTavrodMigrationCatalog(migrationManifest(params), {
        signal: context.signal
      })
    }
  }),
  // Why a reference: a source fenced on a manifest no request can carry must still be releasable.
  defineMethod({
    name: 'tavrod.migration.abortCatalogByReference',
    permission: 'host-admin',
    params: TavrodMigrationCatalogReferenceParams,
    handler: async (params, context) => {
      requireMigrationRuntimeClient(context)
      return context.runtime.abortStagedTavrodMigrationCatalogByReference(params, {
        signal: context.signal
      })
    }
  }),
  defineMethod({
    name: 'tavrod.migration.catalogState',
    permission: 'host-admin',
    params: TavrodMigrationCatalogParams,
    handler: async (params, context) => {
      requireMigrationRuntimeClient(context)
      return context.runtime.getTavrodMigrationCatalogState(migrationManifest(params))
    }
  })
]

function migrationManifest(params: z.infer<typeof TavrodMigrationCatalogParams>) {
  const manifest = parseTavrodMigrationManifest(params.manifest)
  // Raw, not parsed: parsing drops fields this host predates, which a newer client signed.
  assertTavrodMigrationManifestDigest(params.manifest)
  assertTavrodMigrationSourceServedHere(manifest.source)
  return manifest
}

function requireMigrationRuntimeClient(context: RpcContext): void {
  if (context.clientKind !== 'runtime' || !context.pairedDeviceId) {
    throw new Error('tavrod_migration_runtime_client_required')
  }
}
