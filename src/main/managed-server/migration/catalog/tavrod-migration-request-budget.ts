import type { TavrodMigrationManifest } from '../../../../shared/tavrod-migration/tavrod-migration-manifest'
import {
  REMOTE_RUNTIME_MAX_INBOUND_REQUEST_JSON_BYTES,
  REMOTE_RUNTIME_REQUEST_ENVELOPE_RESERVE_BYTES
} from '../../../../shared/remote-runtime/remote-runtime-memory-limits'
import { describeOversizedTavrodMigrationPayload } from './tavrod-migration-payload-capacity'

/** The largest catalog-request params that still fit the host's sealed inbound frame. */
export const TAVROD_MIGRATION_REQUEST_PARAMS_BUDGET_BYTES =
  REMOTE_RUNTIME_MAX_INBOUND_REQUEST_JSON_BYTES - REMOTE_RUNTIME_REQUEST_ENVELOPE_RESERVE_BYTES

/** Reject oversized manifest requests before fencing: stage/state/full abort would all exceed the sealed frame and close its socket. */
export function assertTavrodMigrationRequestFits(params: {
  manifest: TavrodMigrationManifest
}): void {
  if (!tavrodMigrationRequestFits(params)) {
    throw new Error(
      describeOversizedTavrodMigrationPayload(
        params.manifest.payload,
        TAVROD_MIGRATION_REQUEST_PARAMS_BUDGET_BYTES
      )
    )
  }
}

export function tavrodMigrationRequestFits(params: { manifest: TavrodMigrationManifest }): boolean {
  return (
    Buffer.byteLength(JSON.stringify(params), 'utf8') <= TAVROD_MIGRATION_REQUEST_PARAMS_BUDGET_BYTES
  )
}
