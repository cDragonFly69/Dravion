/** IPC for a host an older build changed after conversion: move its newer projects, or keep the server's. */
import { ipcMain } from 'electron'
import type {
  TavrodDeltaMovePreview,
  TavrodDeltaMoveResult
} from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import { listEnvironments } from '../../../../shared/remote-runtime/host-store/runtime-environment-store'
import { requireManagedTavrodInfrastructure } from '../../../managed-server/lifecycle/tavrod-managed-runtime-context'
import { ensureTavrodManagedTunnel } from '../../../managed-server/lifecycle/tavrod-managed-tunnel'
import {
  keepTavrodServerVersion,
  runTavrodDeltaMove
} from '../../../managed-server/migration/cutover/tavrod-migration-delta-move'
import { planTavrodDeltaMove } from '../../../managed-server/migration/cutover/tavrod-migration-delta-plan'
import { censusHostRelayTerminalsFor } from '../../../ssh/legacy-relay/endpoints/ssh-host-relay-census-for-target'
import {
  tavrodMigrationDestinationFor,
  tavrodServerAutomationEnablerFor
} from '../../../managed-server/lifecycle/tavrod-runtime-conversion-wiring'
import { enableMovedTavrodAutomationsForTarget } from '../../../persistence/migrating-tavrod-catalog/retained-source/tavrod-migration-moved-automations'
import { requiredString } from './tavrod-runtime-lifecycle-handlers'
import { publishResolvedChangedHostStatus } from './runtime-environment-managed-tunnel'
import { runTargetLifecycle } from '../../ssh/ssh-target-lifecycle-queue'

export function registerTavrodDeltaMoveHandlers(getUserDataPath: () => string): void {
  ipcMain.handle(
    'runtimeEnvironments:previewTavrodDeltaMove',
    (_event, args: { sshTargetId: string }): TavrodDeltaMovePreview => {
      const { store, target } = requireChangedHost(args)
      const plan = planTavrodDeltaMove(getUserDataPath(), store, target)
      const { sshTargetId, environmentId, added, notReflected, blockers } = plan
      return { sshTargetId, environmentId, added, notReflected, blockers }
    }
  )
  ipcMain.handle(
    'runtimeEnvironments:moveTavrodDelta',
    async (_event, args: { sshTargetId: string }): Promise<TavrodDeltaMoveResult> => {
      const userDataPath = getUserDataPath()
      const { store, claims, target } = requireChangedHost(args)
      const environment = (await listEnvironments(userDataPath)).find(
        (entry) => entry.id === target.tavrodFence?.environmentId
      )
      if (!environment) {
        throw new Error('This host’s Tavro server is no longer registered.')
      }
      const result = await runTavrodDeltaMove({
        userDataPath,
        store,
        claims,
        target,
        environment,
        connectDestination: async () =>
          tavrodMigrationDestinationFor(
            await ensureTavrodManagedTunnel(userDataPath, environment.id)
          ),
        censusHost: censusHostRelayTerminalsFor(target),
        runTargetLifecycle
      })
      if (result.outcome === 'moved') {
        // Tunnel repair may have re-paired the server; read its current credentials.
        const paired = (await listEnvironments(userDataPath)).find(
          (entry) => entry.id === environment.id
        )
        const automationsLeftDisabled = await enableMovedTavrodAutomationsForTarget(
          userDataPath,
          target.id,
          tavrodServerAutomationEnablerFor(paired ?? environment)
        ).catch((error: unknown) => {
          console.warn('[ssh] Could not re-enable moved automations:', error)
          return 0
        })
        publishResolvedChangedHostStatus(target, environment.id, automationsLeftDisabled)
      }
      return result
    }
  )
  ipcMain.handle(
    'runtimeEnvironments:keepTavrodServerVersion',
    async (_event, args: { sshTargetId: string }): Promise<void> => {
      const { store, claims, target, environmentId } = requireChangedHost(args)
      await runTargetLifecycle(target.id, () =>
        keepTavrodServerVersion({ userDataPath: getUserDataPath(), store, claims, target })
      )
      publishResolvedChangedHostStatus(target, environmentId)
    }
  )
}

function requireChangedHost(args: { sshTargetId: string } | undefined) {
  const sshTargetId = requiredString(args?.sshTargetId, 'SSH target')
  const { targetStore, claims } = requireManagedTavrodInfrastructure()
  const store = targetStore.getTavrodMigrationSource()
  const target = store.getSshTarget(sshTargetId)
  if (!target?.tavrodFence?.sourceChangedAt) {
    throw new Error('This SSH host has no changes from an older Tavro to resolve.')
  }
  return { store, claims, target, environmentId: target.tavrodFence.environmentId }
}
