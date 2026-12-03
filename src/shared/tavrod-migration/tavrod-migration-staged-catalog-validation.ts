import type { TavrodMigrationStagedCatalog } from './tavrod-migration-manifest'
import {
  TAVROD_MIGRATION_MANIFEST_VERSION,
  parseTavrodMigrationManifest
} from './tavrod-migration-manifest-validation'
import { isRecord } from './tavrod-migration-manifest-fields'

export const MAX_TAVROD_MIGRATION_STAGED_CATALOGS = 4

export function normalizeTavrodMigrationStagedCatalogs(
  value: unknown
): TavrodMigrationStagedCatalog[] {
  if (!Array.isArray(value)) {
    return []
  }
  const staged: TavrodMigrationStagedCatalog[] = []
  const seen = new Set<string>()
  for (let index = value.length - 1; index >= 0; index--) {
    try {
      const entry = parseStagedCatalog(value[index])
      if (!seen.has(entry.manifest.migrationId)) {
        seen.add(entry.manifest.migrationId)
        staged.push(entry)
        if (staged.length === MAX_TAVROD_MIGRATION_STAGED_CATALOGS) {
          break
        }
      }
    } catch {
      // Invalid staging cannot prove fencing; drop it fail-closed.
    }
  }
  // Keep the migration journal runnable in the documented Node 18 rollback slot.
  return staged.reduceRight<TavrodMigrationStagedCatalog[]>((reversed, entry) => {
    reversed.push(entry)
    return reversed
  }, [])
}

function parseStagedCatalog(value: unknown): TavrodMigrationStagedCatalog {
  if (!isRecord(value) || value.version !== TAVROD_MIGRATION_MANIFEST_VERSION) {
    throw new Error('tavrod_migration_staged_catalog_invalid')
  }
  const stagedAt = typeof value.stagedAt === 'string' ? value.stagedAt : ''
  if (!Number.isFinite(Date.parse(stagedAt))) {
    throw new Error('tavrod_migration_staged_at_invalid')
  }
  return {
    version: TAVROD_MIGRATION_MANIFEST_VERSION,
    manifest: parseTavrodMigrationManifest(value.manifest),
    stagedAt
  }
}
