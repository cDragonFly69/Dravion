import { TAVROD_MIGRATION_SSH_RELAY_SOURCE_KIND } from '../../../shared/tavrod-migration/tavrod-migration-source-kind'
import type { SshTarget } from '../../../shared/remote-runtime/ssh/ssh-types'
import { collectTavrodMigrationSourceCatalog } from '../../persistence/migrating-tavrod-catalog/source/catalog/tavrod-source-catalog'
import type { Store } from '../../persistence/loading-store/store'
import { createTavrodMigrationManifest } from '../../persistence/migrating-tavrod-catalog/source/catalog/tavrod-migration-manifest-export'
import { IDENTITY_TAVROD_MIGRATION_PATH_REWRITER } from '../../persistence/migrating-tavrod-catalog/path-rewrite/tavrod-migration-path-rewrite'
import type {
  TavrodMigrationSource,
  TavrodMigrationSourceCutoverPort
} from '../../managed-server/migration/cutover/tavrod-migration-source'
import { assertTavrodMigrationSourceUnchanged } from './tavrod-migration-source-assertions'
import {
  fenceTavrodMigrationSource,
  releaseTavrodMigrationFence,
  resolveTavrodMigrationFence
} from './tavrod-migration-source-fence'
import {
  assessTavrodMigrationTerminals,
  retireProvenExitedLeases,
  type CensusHostRelayTerminals
} from './tavrod-migration-terminal-gate'
import type { SshTargetTavrodClaims } from '../targets/ssh-target-tavrod-claims'
import type { TavrodMigrationPreflightStore } from '../targets/ssh-target-tavrod-preflight'
import type { TavrodMigrationPaneLeasePredicate } from './tavrod-migration-bridged-panes'

type SshRelayCutoverDeps = {
  userDataPath: string
  store: TavrodMigrationPreflightStore
  claims: SshTargetTavrodClaims
  /** Rebuild copied stores for every check so later edits remain visible. */
  freshSource?: () => TavrodMigrationPreflightStore
  signal?: AbortSignal
}

export function sshRelayMigrationCutoverPort(
  deps: SshRelayCutoverDeps
): TavrodMigrationSourceCutoverPort {
  return {
    verifyFence: (cutover) =>
      assertTavrodMigrationSourceUnchanged(
        { userDataPath: deps.userDataPath, store: deps.freshSource?.() ?? deps.store },
        cutover
      ),
    releaseFence: (cutover) => releaseTavrodMigrationFence(deps, cutover)
  }
}

export function createSshRelayMigrationSource(
  deps: SshRelayCutoverDeps & {
    store: TavrodMigrationPreflightStore &
      Pick<Store, 'getSshRemotePtyLeases' | 'markSshRemotePtyLease'>
    target: SshTarget
    /** Every relay endpoint on the host's account; without it exit can never be proven. */
    censusHost?: CensusHostRelayTerminals | null
    isBridgedPaneLease?: TavrodMigrationPaneLeasePredicate
  }
): TavrodMigrationSource {
  const { userDataPath, store, target } = deps
  return {
    ...sshRelayMigrationCutoverPort(deps),
    kind: TAVROD_MIGRATION_SSH_RELAY_SOURCE_KIND,
    journalKey: target.id,
    collectCatalog: () => collectTavrodMigrationSourceCatalog(store, target),
    exportManifest: (options = {}) =>
      createTavrodMigrationManifest(store, target, {
        ...options,
        rewrite: IDENTITY_TAVROD_MIGRATION_PATH_REWRITER
      }),
    assessTerminals: () => assessTavrodMigrationTerminals(store, target.id, deps.censusHost),
    retireProvenExitedTerminals: (proof) => retireProvenExitedLeases(store, target.id, proof),
    resolveFence: () => resolveTavrodMigrationFence(userDataPath, target),
    acquireFence: (args) =>
      fenceTavrodMigrationSource({
        userDataPath,
        store,
        claims: deps.claims,
        targetId: target.id,
        isBridgedPaneLease: deps.isBridgedPaneLease,
        ...args
      })
  }
}
