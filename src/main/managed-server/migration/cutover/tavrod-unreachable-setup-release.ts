/** Release conversion setups stranded before staging by refused SSH forwarding. Stop any activated slot, unregister, then use undeployed-fence release; source rows remain intact for retry. */
import { listEnvironments } from '../../../../shared/remote-runtime/host-store/runtime-environment-store'
import { removeManagedTavrodEnvironment } from '../../../../shared/remote-runtime/host-store/runtime-environment-managed-tavrod-store'
import { findTavrodMigrationSourceCutoverForTarget } from '../../../persistence/migrating-tavrod-catalog/cutover-journals/tavrod-migration-cutover-journal'
import { releaseUndeployedMigrationFence } from '../../../ssh/migration-source/tavrod-migration-source-fence'
import { closeTavrodManagedTunnel } from '../../lifecycle/tavrod-managed-tunnel'
import type { SshTargetTavrodClaims } from '../../../ssh/targets/ssh-target-tavrod-claims'
import { withTavrodActivationLock } from '../../activation/tavrod-activation-lock'
import { withDeactivatedVersionCommitted } from '../../activation/tavrod-activation-record'
import {
  readTavrodActivationRecord,
  writeTavrodActivationRecord
} from '../../activation/tavrod-activation-record-store'
import { managedTavrodSlot } from '../../lifecycle/tavrod-managed-runtime-context'
import { resolveTavrodRemoteContext } from '../../install/tavrod-remote-context'
import { tavrodStopFreedTheHost } from '../../install/tavrod-remote-process-control'
import { tavrodSlotDir, stopTavrodSlot } from '../../activation/tavrod-recovery-slot'

import {
  getSshConnectionManager,
  getSshTargetRegistryStore
} from '../../../ssh/targets/ssh-target-registry'
import { errorMessage } from '../../../../shared/errors/error-message'

export async function releaseUnreachableTavrodSetup(args: {
  userDataPath: string
  claims: SshTargetTavrodClaims
  targetId: string
  signal?: AbortSignal
}): Promise<void> {
  const cutover = findTavrodMigrationSourceCutoverForTarget(args.userDataPath, args.targetId)
  // Staged/committed destinations require their own evidence before release.
  if (cutover?.phase !== 'source-fenced') {
    return
  }
  const environmentId = cutover.destinationEnvironmentId
  await closeTavrodManagedTunnel(environmentId).catch(() => undefined)
  await stopStrandedTavrod(args.targetId, args.signal).catch((error: unknown) => {
    console.warn(`[tavrod] Could not stop the unreachable setup's server: ${errorMessage(error)}`)
  })
  const isRegistered = async (id: string): Promise<boolean> =>
    (await listEnvironments(args.userDataPath)).some((entry) => entry.id === id)
  // Unregister first so an interrupted release leaves a recoverable undeployed fence.
  if (await isRegistered(environmentId)) {
    await removeManagedTavrodEnvironment(args.userDataPath, environmentId)
  }
  await releaseUndeployedMigrationFence({
    userDataPath: args.userDataPath,
    claims: args.claims,
    targetId: args.targetId,
    isDestinationRegistered: isRegistered,
    signal: args.signal
  })
}

/** Clear active only after proven slot exit; daemon terminals may outlive it. */
async function stopStrandedTavrod(targetId: string, signal?: AbortSignal): Promise<void> {
  const target = getSshTargetRegistryStore()?.getTarget(targetId)
  const connectionManager = getSshConnectionManager()
  if (!target || !connectionManager) {
    return
  }
  const context = await resolveTavrodRemoteContext(
    target,
    await connectionManager.connect(target),
    signal
  )
  if (!context.activationRecord.active) {
    return
  }
  // Port is irrelevant because this recovery never launches a slot.
  const slot = managedTavrodSlot(context, 0, signal)
  await withTavrodActivationLock(
    slot,
    async () => {
      const record = await readTavrodActivationRecord(slot)
      if (!record.active) {
        return
      }
      const stopped = await stopTavrodSlot(slot, tavrodSlotDir(slot, record.active), false)
      if (tavrodStopFreedTheHost(stopped)) {
        await writeTavrodActivationRecord(slot, withDeactivatedVersionCommitted(record))
      }
    },
    () => undefined
  )
}
