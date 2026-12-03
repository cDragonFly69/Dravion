import { encodePairingOffer } from '../../../shared/remote-runtime/pairing/pairing'
import {
  getPreferredPairingOffer,
  type KnownRuntimeEnvironment
} from '../../../shared/remote-runtime/host-catalog/runtime-environments'
import { disconnectRegisteredSshTarget } from '../../ipc/ssh/ssh-session-teardown'
import type { TavrodMigrationDestinationCatalog } from '../migration/cutover/tavrod-migration-cutover-coordinator'
import {
  abortRemoteTavrodMigrationCatalog,
  commitRemoteTavrodMigrationCatalog,
  readRemoteTavrodMigrationCatalogState,
  stageRemoteTavrodMigrationCatalog
} from '../migration/catalog/tavrod-migration-catalog-client'
import {
  listRemoteTavrodRepositories,
  type TavrodServerRepository
} from '../migration/linking/tavrod-server-repositories'
import {
  stageRemoteTavrodMigrationBlobChunk,
  stageRemoteTavrodMigrationSnapshotChunk
} from '../migration/transfers/tavrod-migration-chunk-client'
import { readRemoteTavrodMigrationCapabilities } from '../migration/catalog/tavrod-migration-capabilities-client'
import { abortRemoteTavrodMigrationCatalogByReference } from '../migration/catalog/tavrod-migration-catalog-reference-client'
import {
  enableRemoteTavrodAutomation,
  type EnableServerAutomation
} from '../../persistence/migrating-tavrod-catalog/retained-source/tavrod-migration-moved-automations'
import { censusHostRelayTerminalsFor } from '../../ssh/legacy-relay/endpoints/ssh-host-relay-census-for-target'
import { isBridgeableLease } from '../../ssh/legacy-relay/bridge/legacy-relay-bridge-leases'
import type { TavrodManagedConversionArgs } from './tavrod-runtime-conversion'

import {
  listRemoteTavrodFolderCatalog,
  type TavrodServerFolderCatalog
} from '../migration/linking/tavrod-server-folder-workspaces'

export function tavrodMigrationDestinationFor(
  environment: KnownRuntimeEnvironment
): TavrodMigrationDestinationCatalog {
  const pairingCode = encodePairingOffer(getPreferredPairingOffer(environment))
  const options = environment.runtimeId ? { expectedRuntimeId: environment.runtimeId } : {}
  return {
    readState: (manifest) => readRemoteTavrodMigrationCatalogState(pairingCode, manifest, options),
    stage: (manifest) => stageRemoteTavrodMigrationCatalog(pairingCode, manifest, options),
    commit: (manifest) => commitRemoteTavrodMigrationCatalog(pairingCode, manifest, options),
    abort: (manifest) => abortRemoteTavrodMigrationCatalog(pairingCode, manifest, options),
    abortByReference: (manifest) =>
      abortRemoteTavrodMigrationCatalogByReference(pairingCode, manifest, options),
    stageChunk: (request) => stageRemoteTavrodMigrationSnapshotChunk(pairingCode, request, options),
    readCapabilities: () => readRemoteTavrodMigrationCapabilities(pairingCode, options),
    stageBlobChunk: (request) => stageRemoteTavrodMigrationBlobChunk(pairingCode, request, options)
  }
}

export function tavrodServerRepositoriesFor(
  environment: KnownRuntimeEnvironment
): Promise<TavrodServerRepository[]> {
  const pairingCode = encodePairingOffer(getPreferredPairingOffer(environment))
  return listRemoteTavrodRepositories(
    pairingCode,
    environment.runtimeId ? { expectedRuntimeId: environment.runtimeId } : {}
  )
}

export function tavrodServerFolderCatalogFor(
  environment: KnownRuntimeEnvironment
): Promise<TavrodServerFolderCatalog> {
  const pairingCode = encodePairingOffer(getPreferredPairingOffer(environment))
  return listRemoteTavrodFolderCatalog(
    pairingCode,
    environment.runtimeId ? { expectedRuntimeId: environment.runtimeId } : {}
  )
}

export function tavrodServerAutomationEnablerFor(
  environment: KnownRuntimeEnvironment
): EnableServerAutomation {
  const pairingCode = encodePairingOffer(getPreferredPairingOffer(environment))
  const options = environment.runtimeId ? { expectedRuntimeId: environment.runtimeId } : {}
  return (automation) => enableRemoteTavrodAutomation(pairingCode, automation, options)
}

export function conversionCollaborators(): Pick<
  TavrodManagedConversionArgs,
  | 'destinationFor'
  | 'serverRepositoriesFor'
  | 'serverFolderCatalogFor'
  | 'serverAutomationEnablerFor'
  | 'censusHost'
  | 'isBridgedPaneLease'
  | 'releaseDirectSession'
> {
  return {
    destinationFor: tavrodMigrationDestinationFor,
    serverRepositoriesFor: tavrodServerRepositoriesFor,
    serverFolderCatalogFor: tavrodServerFolderCatalogFor,
    serverAutomationEnablerFor: tavrodServerAutomationEnablerFor,
    censusHost: (target) => censusHostRelayTerminalsFor(target)(),
    isBridgedPaneLease: isBridgeableLease,
    releaseDirectSession: disconnectRegisteredSshTarget
  }
}
