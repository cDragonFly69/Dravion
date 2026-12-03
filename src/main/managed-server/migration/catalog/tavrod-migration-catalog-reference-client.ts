import { parseTavrodMigrationCatalogReferenceAbortResult } from '../../../../shared/tavrod-migration/tavrod-migration-catalog-state'
import type {
  TavrodMigrationCatalogReference,
  TavrodMigrationCatalogReferenceAbortResult
} from '../../../../shared/tavrod-migration/tavrod-migration-manifest'
import { TAVROD_MIGRATION_CATALOG_ABORT_BY_REFERENCE_RUNTIME_CAPABILITY } from '../../../../shared/remote-runtime/protocol/tavrod-runtime-capabilities'
import { parsePairingCode } from '../../../../shared/remote-runtime/pairing/pairing'
import type { RuntimeRpcResponse } from '../../../../shared/remote-runtime/rpc/runtime-rpc-envelope'
import {
  TAVROD_MIGRATION_DESTINATION_UNSUPPORTED,
  sendSupportedMigrationRequest,
  type CatalogRequestOptions
} from './tavrod-migration-request'

/** Unlike migration-unsupported, this refusal cannot prove no earlier stage exists. */
export const TAVROD_MIGRATION_DESTINATION_ABORT_BY_REFERENCE_UNSUPPORTED =
  'tavrod_migration_destination_abort_by_reference_unsupported:Update Tavro on this host to cancel this move.'

/** Abort by manifest identity when the full request cannot fit the sealed frame. */
export async function abortRemoteTavrodMigrationCatalogByReference(
  pairingCode: string,
  manifest: TavrodMigrationCatalogReference,
  options: CatalogRequestOptions = {}
): Promise<TavrodMigrationCatalogReferenceAbortResult> {
  const pairing = parsePairingCode(pairingCode)
  if (!pairing) {
    throw new Error('tavrod_migration_pairing_code_invalid')
  }
  let supportsReference = false
  let response: RuntimeRpcResponse<unknown>
  try {
    response = await sendSupportedMigrationRequest(
      pairing,
      'tavrod.migration.abortCatalogByReference',
      { migrationId: manifest.migrationId, manifestSha256: manifest.manifestSha256 },
      options,
      false,
      null,
      (capabilities) => {
        supportsReference = capabilities.includes(
          TAVROD_MIGRATION_CATALOG_ABORT_BY_REFERENCE_RUNTIME_CAPABILITY
        )
        if (!supportsReference) {
          throw new Error(TAVROD_MIGRATION_DESTINATION_ABORT_BY_REFERENCE_UNSUPPORTED)
        }
      }
    )
  } catch (error) {
    // A missing method on a host that advertised it proves nothing about what it staged.
    if (
      supportsReference &&
      error instanceof Error &&
      error.message === TAVROD_MIGRATION_DESTINATION_UNSUPPORTED
    ) {
      throw new Error(TAVROD_MIGRATION_DESTINATION_ABORT_BY_REFERENCE_UNSUPPORTED)
    }
    throw error
  }
  if (!response.ok) {
    throw new Error(`tavrod_migration_abort_failed:${response.error.message}`)
  }
  return parseTavrodMigrationCatalogReferenceAbortResult(response.result, manifest)
}
