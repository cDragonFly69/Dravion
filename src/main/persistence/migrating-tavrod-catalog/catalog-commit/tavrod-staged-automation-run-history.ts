import {
  tavrodMigrationAutomationRunHistoryBlob,
  withTavrodMigrationAutomationRunHistory
} from '../../../../shared/tavrod-migration/tavrod-migration-automation-run-history'
import type { TavrodMigrationManifest } from '../../../../shared/tavrod-migration/tavrod-migration-manifest'
import { readTavrodMigrationBlob } from '../blob-transfer/tavrod-migration-blob-staging'

/** The manifest signs the history's digest, so its rows import with the catalog or not at all. */
export function withStagedAutomationRunHistory(
  manifest: TavrodMigrationManifest,
  blobRoot: string
): TavrodMigrationManifest {
  const ref = manifest.payload.dormantState?.automationRunHistory
  if (!ref) {
    return manifest
  }
  const descriptor = tavrodMigrationAutomationRunHistoryBlob(ref)
  return withTavrodMigrationAutomationRunHistory(
    manifest,
    readTavrodMigrationBlob(manifest, blobRoot, descriptor).toString('utf8')
  )
}
