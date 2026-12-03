import { createHash } from 'node:crypto'
import {
  tavrodMigrationManifestHashInput,
  serializeTavrodMigrationValue,
  type TavrodMigrationManifest
} from '../../../shared/tavrod-migration/tavrod-migration-manifest'

export function computeTavrodMigrationManifestSha256(
  manifest: Omit<TavrodMigrationManifest, 'manifestSha256'>
): string {
  return createHash('sha256').update(tavrodMigrationManifestHashInput(manifest)).digest('hex')
}

/** Hash the received manifest: unknown fields from newer peers are part of its signature. */
export function assertTavrodMigrationManifestDigest(manifest: unknown): void {
  if (typeof manifest !== 'object' || manifest === null || Array.isArray(manifest)) {
    throw new Error('tavrod_migration_manifest_invalid')
  }
  const unsigned = Object.fromEntries(
    Object.entries(manifest).filter(([key]) => key !== 'manifestSha256')
  )
  const digest = createHash('sha256').update(serializeTavrodMigrationValue(unsigned)).digest('hex')
  if (!('manifestSha256' in manifest) || digest !== manifest.manifestSha256) {
    throw new Error('tavrod_migration_manifest_digest_mismatch')
  }
}
