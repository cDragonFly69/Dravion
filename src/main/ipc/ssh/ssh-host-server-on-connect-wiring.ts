import { getAppEnvironment } from '../../../shared/app-lifecycle/app-environment'
import {
  getManagedTavrodFenceEnvironmentId,
  managedTavrodServerName
} from '../../../shared/remote-runtime/ssh/managed-tavrod-ssh-owner'
import { listEnvironments } from '../../../shared/remote-runtime/host-store/runtime-environment-store'
import { findTavrodMigrationSourceCutoverForTarget } from '../../persistence/migrating-tavrod-catalog/cutover-journals/tavrod-migration-cutover-journal'
import { abandonTavrodConversion } from '../../managed-server/migration/cutover/tavrod-conversion-abandon'
import { retainTavrodMigrationSource } from '../../persistence/migrating-tavrod-catalog/retained-source/tavrod-migration-source-retention'
import { enableMovedTavrodAutomationsForTarget } from '../../persistence/migrating-tavrod-catalog/retained-source/tavrod-migration-moved-automations'
import { hasTavrodTemplate } from '../../tavrod/artifact-slots/tavrod-artifact-materializer'
import { isTavrodHostUnavailableFixableOnHost } from '../../tavrod/diagnostics/tavrod-host-unavailable'
import { managedServerUpdateDeps } from '../../ssh/host-server/managed-server-update-deps'
import { ensureTavrodManagedTunnel } from '../../managed-server/lifecycle/tavrod-managed-tunnel'
import { verifyTavrodManagedServing } from '../../managed-server/lifecycle/tavrod-managed-serving-verify'
import { convertSshTargetToManagedTavrod } from '../../managed-server/lifecycle/tavrod-runtime-conversion'
import {
  tavrodMigrationDestinationFor,
  tavrodServerAutomationEnablerFor,
  tavrodServerFolderCatalogFor,
  tavrodServerRepositoriesFor
} from '../../managed-server/lifecycle/tavrod-runtime-conversion-wiring'
import { createManagedTavrodEnvironment } from '../../managed-server/lifecycle/tavrod-runtime-deployment'
import type { HostServerOnConnectDeps } from '../../ssh/host-server/ssh-host-server-on-connect'
import {
  censusSshHostRelaysBeforeSession,
  relayTerminalsOnConnect
} from '../../ssh/legacy-relay/endpoints/ssh-host-relay-terminals-on-connect'
import { requireManagedTavrodInfrastructure } from '../../managed-server/lifecycle/tavrod-managed-runtime-context'
import { censusHostRelayTerminalsFor } from '../../ssh/legacy-relay/endpoints/ssh-host-relay-census-for-target'
import { setSshHostServerStatus } from '../../ssh/host-server/ssh-host-server-status'
import { trackSshHostServerEvent } from '../../ssh/host-server/ssh-host-server-telemetry'
import { knownSshHostPlatform } from '../../ssh/remote-host/ssh-host-platform-memo'
import { knownTavrodTunnelTransport } from '../../managed-server/lifecycle/tavrod-tunnel-transport-memo'
import { getSshTargetRegistryStore } from '../../ssh/targets/ssh-target-registry'
import { releaseUnreachableTavrodSetup } from '../../managed-server/migration/cutover/tavrod-unreachable-setup-release'
import { broadcastSshState } from './ssh-renderer-broadcast'
import { connectInFlight } from './ssh-connect-attempt-registry'
import { startLegacyRelayBridge } from '../../ssh/legacy-relay/bridge/legacy-relay-bridge-registry'
import { isBridgeableLease } from '../../ssh/legacy-relay/bridge/legacy-relay-bridge-leases'

export function hostServerOnConnectDeps(userDataPath: string): HostServerOnConnectDeps {
  const registry = getSshTargetRegistryStore()!
  const claims = registry.getTavrodRuntimeClaims()
  const store = registry.getTavrodMigrationSource()
  const appVersion = getAppEnvironment().getVersion()
  const isRegistered = async (environmentId: string): Promise<boolean> =>
    (await listEnvironments(userDataPath)).some((entry) => entry.id === environmentId)
  return {
    // A fence alone may be unfinished setup; only registered servers count.
    managedEnvironmentId: async (target) => {
      const environmentId = getManagedTavrodFenceEnvironmentId(target)
      return environmentId && (await isRegistered(environmentId)) ? environmentId : null
    },
    ensureTunnel: async (environmentId) => {
      await ensureTavrodManagedTunnel(userDataPath, environmentId)
    },
    ensureServing: (environmentId) => verifyTavrodManagedServing(userDataPath, environmentId),
    retainCommittedSource: async (target) => {
      const head = findTavrodMigrationSourceCutoverForTarget(userDataPath, target.id)
      if (head?.phase !== 'destination-committed') {
        return 0
      }
      await retainTavrodMigrationSource(userDataPath, head.migrationId, store)
      // Retry what earlier connects could not reach the server to re-enable.
      const environment = (await listEnvironments(userDataPath)).find(
        (entry) => entry.id === head.destinationEnvironmentId
      )
      return environment
        ? enableMovedTavrodAutomationsForTarget(
            userDataPath,
            target.id,
            tavrodServerAutomationEnablerFor(environment)
          )
        : 0
    },
    hasTemplate: hasTavrodTemplate,
    recordedUnavailable: (target) =>
      target.managedServerUnavailable?.appVersion === appVersion
        ? target.managedServerUnavailable.reason
        : null,
    recordUnavailable: (target, reason) => {
      if (!isTavrodHostUnavailableFixableOnHost(reason)) {
        registry.updateTarget(target.id, { managedServerUnavailable: { reason, appVersion } })
      }
    },
    ...managedServerUpdateDeps(userDataPath),
    isEmptyHost: (target) => {
      // An interrupted empty-host deploy passes its own claim, recorded by its provisioning intent.
      const environmentId = getManagedTavrodFenceEnvironmentId(target)
      return claims.preflight(
        target.id,
        environmentId
          ? { environmentId, recorded: target.tavrodProvisioning !== undefined }
          : undefined
      ).claimable
    },
    relayTerminals: (target) =>
      relayTerminalsOnConnect({
        store,
        targetId: target.id,
        censusHost: async () =>
          censusSshHostRelaysBeforeSession(
            await requireManagedTavrodInfrastructure().connectionManager.connect(target),
            target.id
          )
      }),
    deploy: (target) =>
      createManagedTavrodEnvironment(userDataPath, {
        name: target.tavrodProvisioning?.name ?? managedTavrodServerName(target),
        sshTargetId: target.id
      }),
    convert: async (target, hostProof) => {
      // COMPAT(legacy-relay-bridge): find the panes old relays still run before the tabs remount.
      if (hostProof?.bridged) {
        await startLegacyRelayBridge(target.id)
      }
      const converted = await convertSshTargetToManagedTavrod(userDataPath, {
        sshTargetId: target.id,
        name: managedTavrodServerName(target),
        // The connect's own census already answered; a conversion before any session reuses it.
        censusHost: (host) =>
          hostProof ? Promise.resolve(hostProof) : censusHostRelayTerminalsFor(host)(),
        isBridgedPaneLease: isBridgeableLease,
        // Releasing the direct session here would cancel the connect that requested conversion.
        destinationFor: tavrodMigrationDestinationFor,
        serverRepositoriesFor: tavrodServerRepositoriesFor,
        serverFolderCatalogFor: tavrodServerFolderCatalogFor,
        serverAutomationEnablerFor: tavrodServerAutomationEnablerFor
      })
      // A quiet retry's refusal is not the user's attempt, so it keeps their consent.
      const quiet = connectInFlight.get(target.id)?.quiet?.active === true
      if (converted.outcome === 'converted' || (converted.outcome === 'refused' && !quiet)) {
        // Move-anyway consent covers one attempt; retain it on failure so held-fence verification can resume.
        registry.updateTarget(target.id, { managedServerLeaveBehind: undefined })
      }
      return converted
    },
    abandonDeploy: async (target) => {
      const environmentId =
        getManagedTavrodFenceEnvironmentId(target) ??
        getManagedTavrodFenceEnvironmentId(registry.getTarget(target.id))
      if (environmentId && !(await isRegistered(environmentId))) {
        claims.release(target.id, environmentId)
        await claims.flush()
      }
    },
    hasUnfinishedConversion: (target) => {
      const head = findTavrodMigrationSourceCutoverForTarget(userDataPath, target.id)
      return (
        head !== null &&
        !head.supersedesMigrationId &&
        (head.phase === 'source-fenced' || head.phase === 'destination-staged')
      )
    },
    abandonConversion: async (target) => {
      await abandonTavrodConversion({
        userDataPath,
        store,
        claims,
        targetId: target.id,
        destinationFor: tavrodMigrationDestinationFor
      })
    },
    isFencedBeforeStaging: (target) =>
      findTavrodMigrationSourceCutoverForTarget(userDataPath, target.id)?.phase === 'source-fenced',
    releaseUnreachableSetup: (target) =>
      releaseUnreachableTavrodSetup({ userDataPath, claims, targetId: target.id }),
    // Read at report time: a deploy or conversion learns the platform while the decision runs.
    report: (target, event) =>
      trackSshHostServerEvent(
        event,
        knownSshHostPlatform(target.id),
        knownTavrodTunnelTransport(target.id)
      ),
    progress: (target, phase) => {
      // Cancelled decisions keep running; their progress must not revive connection status.
      const attempt = connectInFlight.get(target.id)
      if (!attempt || attempt.quiet?.active) {
        return
      }
      setSshHostServerStatus(target.id, { kind: 'setting-up', phase })
      broadcastSshState(target.id, {
        targetId: target.id,
        status: 'connecting',
        error: null,
        reconnectAttempt: 0
      })
    }
  }
}
