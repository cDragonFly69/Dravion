import { ipcMain } from 'electron'
import type { TavrodManagedRuntimeStatus } from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import { createManagedTavrodEnvironment } from '../../../managed-server/lifecycle/tavrod-runtime-deployment'
import { getManagedTavrodRuntimeStatus } from '../../../managed-server/lifecycle/tavrod-runtime-status'

export function registerTavrodRuntimeLifecycleHandlers(options: {
  getUserDataPath: () => string
}): void {
  ipcMain.handle(
    'runtimeEnvironments:deployTavrod',
    async (_event, args: { name: string; sshTargetId: string; force?: boolean }) =>
      createManagedTavrodEnvironment(options.getUserDataPath(), {
        name: requiredString(args?.name, 'Server name'),
        sshTargetId: requiredString(args?.sshTargetId, 'SSH target'),
        force: args?.force === true
      })
  )
  ipcMain.handle(
    'runtimeEnvironments:getTavrodStatus',
    (_event, args: { selector: string }): Promise<TavrodManagedRuntimeStatus> =>
      getManagedTavrodRuntimeStatus(
        options.getUserDataPath(),
        requiredString(args?.selector, 'Server')
      )
  )
}

export function requiredString(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${label} is required.`)
  }
  return value.trim()
}
