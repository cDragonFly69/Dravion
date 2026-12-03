import { redactRuntimeEnvironment } from '../../../shared/remote-runtime/host-catalog/runtime-environments'
import type { TavrodManagedRecoveryResult } from '../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import { recoverInterruptedTavrodActivation } from '../activation/tavrod-activation-recovery'
import { managedTavrodSlot, resolveLinkedTavrodContext } from './tavrod-managed-runtime-context'

import { refreshMaintainedTavrodPairing } from './tavrod-maintenance-pairing-refresh'
import type { LifecycleArgs } from './tavrod-managed-lifecycle'
import { withManagedTavrodLifecycle, followLaunchedServerPort } from './tavrod-managed-lifecycle'

export async function recoverManagedTavrodEnvironment(
  userDataPath: string,
  args: LifecycleArgs & { acceptChangedState?: boolean }
): Promise<TavrodManagedRecoveryResult> {
  return await withManagedTavrodLifecycle(
    userDataPath,
    args.selector,
    async ({ environment, deployment }) => {
      const context = await resolveLinkedTavrodContext(environment, deployment, args.signal)
      const result = await recoverInterruptedTavrodActivation({
        ...managedTavrodSlot(context, deployment.remotePort, args.signal),
        acceptChangedState: args.acceptChangedState === true
      })
      if (result.outcome !== 'recovered') {
        return result
      }
      const updated = result.readiness
        ? await refreshMaintainedTavrodPairing(userDataPath, environment.id, result.readiness)
        : environment
      if (result.activeVersion) {
        await followLaunchedServerPort(userDataPath, environment.id)
      }
      return {
        outcome: 'recovered',
        resolution: result.resolution,
        activeVersion: result.activeVersion,
        environment: redactRuntimeEnvironment(updated)
      }
    }
  )
}
