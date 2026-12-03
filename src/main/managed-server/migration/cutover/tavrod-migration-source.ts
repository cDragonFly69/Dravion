/** Expose fenced-source checks/release through the cutover port; conversion owns terminal assessment, export and fence acquisition. */
import type { TavrodMigrationSourceKind } from '../../../../shared/tavrod-migration/tavrod-migration-source-kind'
import type {
  TavrodMigrationCatalogPayload,
  TavrodMigrationManifest
} from '../../../../shared/tavrod-migration/tavrod-migration-manifest'
import type { TavrodMigrationSourceCutover } from '../../../../shared/tavrod-migration/tavrod-migration-source-cutover'
import type {
  TavrodMigrationExportedBlob,
  TavrodMigrationManifestExportOptions
} from '../../../persistence/migrating-tavrod-catalog/source/catalog/tavrod-migration-manifest-export'
import type {
  TavrodMigrationFenceResult,
  TavrodMigrationFenceState
} from '../../../ssh/migration-source/tavrod-migration-source-fence'
import type { TavrodMigrationTerminalVerdict } from '../../../ssh/migration-source/tavrod-migration-terminal-gate'

export type TavrodMigrationSourceCutoverPort = {
  /** Before every stage and commit; throws unless the fenced source still matches the journal.
   * Returns the bytes of the blobs its manifest names, which that match proves are the journaled ones. */
  verifyFence: (cutover: TavrodMigrationSourceCutover) => TavrodMigrationExportedBlob[]
  /** Drops the fence, then the journal; only on proof the destination holds nothing. */
  releaseFence: (cutover: TavrodMigrationSourceCutover) => Promise<void>
}

type TavrodMigrationFenceAcquireArgs = {
  destinationEnvironmentId: string
  destinationName: string
  terminalProof: TavrodMigrationTerminalVerdict
  now?: () => Date
  signal?: AbortSignal
}

export type TavrodMigrationSource = TavrodMigrationSourceCutoverPort & {
  readonly kind: TavrodMigrationSourceKind
  readonly journalKey: string
  collectCatalog: () => TavrodMigrationCatalogPayload
  /** Rewrite paths before signing; export must not mutate source. */
  exportManifest: (options?: TavrodMigrationManifestExportOptions) => TavrodMigrationManifest
  /** Before the fence. Loss of contact is `unverifiable`, never `exited`. */
  assessTerminals: () => Promise<TavrodMigrationTerminalVerdict>
  retireProvenExitedTerminals: (proof: TavrodMigrationTerminalVerdict) => void
  /** Throws when the journal cannot be read: an unreadable record keeps the source fenced. */
  resolveFence: () => TavrodMigrationFenceState
  /** Journal, then fence, then flush, then the terminal re-check under the fence. */
  acquireFence: (args: TavrodMigrationFenceAcquireArgs) => Promise<TavrodMigrationFenceResult>
}
