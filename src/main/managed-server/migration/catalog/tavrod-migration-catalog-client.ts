import { hasModernAutomationLaunchSetup } from '../../../../shared/automations/launch/automation-launch-setup'
import { automationCanonicalLaunchSetup } from '../../../../shared/automations/launch/automation-canonical-launch-setup'
import { AUTOMATION_LAUNCH_SETUP_RUNTIME_CAPABILITY } from '../../../../shared/automations/automation-runtime-capabilities'
import {
  parseTavrodMigrationCatalogAbortResult,
  parseTavrodMigrationCatalogState
} from '../../../../shared/tavrod-migration/tavrod-migration-catalog-state'

import type {
  TavrodMigrationCatalogAbortResult,
  TavrodMigrationCatalogState,
  TavrodMigrationManifest
} from '../../../../shared/tavrod-migration/tavrod-migration-manifest'

import {
  findUnsupportedMigrationBlobKind,
  tavrodMigrationBlobKindUnsupportedBlocker
} from '../../../../shared/tavrod-migration/tavrod-migration-blob-transfer'

import type { TavrodMigrationBlobDescriptor } from '../../../../shared/tavrod-migration/tavrod-migration-blob-transfer'
import { tavrodMigrationManifestBlobs } from '../../../../shared/tavrod-migration/tavrod-migration-automation-run-history'
import { parsePairingCode } from '../../../../shared/remote-runtime/pairing/pairing'
import { assertTavrodMigrationRequestFits } from './tavrod-migration-request-budget'
import { hasExtraAgentArgs } from '../../../../shared/agent-launch/startup/automation-extra-agent-args'
import { requiredTavrodMigrationSourceCapability } from '../../../../shared/tavrod-migration/tavrod-migration-source-kind'
import type { CatalogRequestOptions } from './tavrod-migration-request'
import { sendSupportedMigrationRequest } from './tavrod-migration-request'

type TavrodCatalogMigrationOperation = 'abort' | 'commit' | 'stage' | 'state'

const METHOD_BY_OPERATION: Record<TavrodCatalogMigrationOperation, string> = {
  abort: 'tavrod.migration.abortCatalog',
  commit: 'tavrod.migration.commitCatalog',
  stage: 'tavrod.migration.stageCatalog',
  state: 'tavrod.migration.catalogState'
}

export function stageRemoteTavrodMigrationCatalog(
  pairingCode: string,
  manifest: TavrodMigrationManifest,
  options: CatalogRequestOptions = {}
): Promise<TavrodMigrationCatalogState> {
  return requestCatalogState(pairingCode, 'stage', manifest, options)
}

/** Expected blobs make the destination refuse incomplete commits. */
export async function commitRemoteTavrodMigrationCatalog(
  pairingCode: string,
  manifest: TavrodMigrationManifest,
  options: CatalogRequestOptions & {
    expectedBlobs?: readonly TavrodMigrationBlobDescriptor[]
  } = {}
): Promise<TavrodMigrationCatalogState> {
  const result = await request(pairingCode, 'commit', manifest, options, options.expectedBlobs)
  return parseTavrodMigrationCatalogState(result, manifest)
}

export function readRemoteTavrodMigrationCatalogState(
  pairingCode: string,
  manifest: TavrodMigrationManifest,
  options: CatalogRequestOptions = {}
): Promise<TavrodMigrationCatalogState> {
  return requestCatalogState(pairingCode, 'state', manifest, options)
}

export async function abortRemoteTavrodMigrationCatalog(
  pairingCode: string,
  manifest: TavrodMigrationManifest,
  options: CatalogRequestOptions = {}
): Promise<TavrodMigrationCatalogAbortResult> {
  const result = await request(pairingCode, 'abort', manifest, options)
  const parsed = parseTavrodMigrationCatalogAbortResult(result, manifest)
  // Older already-absent replies prove no durability, unlike real aborts.
  if (parsed.state === 'absent' && !parsed.aborted && parsed.durableAbsent !== true) {
    throw new Error('tavrod_migration_abort_durability_unverifiable:destination_update_required')
  }
  return parsed
}

async function requestCatalogState(
  pairingCode: string,
  operation: Exclude<TavrodCatalogMigrationOperation, 'abort'>,
  manifest: TavrodMigrationManifest,
  options: CatalogRequestOptions
): Promise<TavrodMigrationCatalogState> {
  const result = await request(pairingCode, operation, manifest, options)
  return parseTavrodMigrationCatalogState(result, manifest)
}

async function request(
  pairingCode: string,
  operation: TavrodCatalogMigrationOperation,
  manifest: TavrodMigrationManifest,
  options: CatalogRequestOptions,
  expectedBlobs: readonly TavrodMigrationBlobDescriptor[] = []
): Promise<unknown> {
  const pairing = parsePairingCode(pairingCode)
  if (!pairing) {
    throw new Error('tavrod_migration_pairing_code_invalid')
  }
  // Preserve exact { manifest } wire shape for blob-free and SSH moves.
  const params = expectedBlobs.length > 0 ? { manifest, expectedBlobs } : { manifest }
  // Validation-size limits can exceed sealed-frame capacity; reject before the host closes the socket.
  assertTavrodMigrationRequestFits(params)
  const imports = operation === 'stage' || operation === 'commit'
  const carriesExtraAgentArgs =
    imports &&
    (manifest.payload.dormantState?.automations ?? []).some((automation) =>
      hasExtraAgentArgs(automation.extraAgentArgs)
    )
  // An older host would drop the blob a manifest names and import without its rows.
  const requiredBlobs = imports
    ? [...expectedBlobs, ...tavrodMigrationManifestBlobs(manifest)]
    : expectedBlobs
  const response = await sendSupportedMigrationRequest(
    pairing,
    METHOD_BY_OPERATION[operation],
    params,
    options,
    carriesExtraAgentArgs,
    // Recheck source capabilities on every operation; older hosts may misparse non-SSH sources.
    requiredTavrodMigrationSourceCapability(manifest.source),
    // Hosts without blob capability would strip expectedBlobs and commit unchecked.
    (capabilities) => {
      if (
        imports &&
        (manifest.payload.dormantState?.automations ?? []).some((automation) =>
          hasModernAutomationLaunchSetup(automationCanonicalLaunchSetup(automation))
        ) &&
        !capabilities.includes(AUTOMATION_LAUNCH_SETUP_RUNTIME_CAPABILITY)
      ) {
        throw new Error(
          'Update Tavro on the destination host to keep automation agent launch settings.'
        )
      }
      const unsupported = findUnsupportedMigrationBlobKind(requiredBlobs, capabilities)
      if (unsupported) {
        throw new Error(tavrodMigrationBlobKindUnsupportedBlocker(unsupported))
      }
    }
  )
  if (!response.ok) {
    throw new Error(`tavrod_migration_${operation}_failed:${response.error.message}`)
  }
  return response.result
}
