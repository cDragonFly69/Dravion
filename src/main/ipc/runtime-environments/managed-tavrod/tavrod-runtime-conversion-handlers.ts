import { ipcMain } from 'electron'
import type {
  TavrodManagedConversionResult,
  TavrodManagedPendingMigrationRow
} from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-managed-runtime'
import { listPendingManagedTavrodMigrations } from '../../../managed-server/lifecycle/tavrod-managed-migration-status'
import { convertSshTargetToManagedTavrod } from '../../../managed-server/lifecycle/tavrod-runtime-conversion'
import { conversionCollaborators } from '../../../managed-server/lifecycle/tavrod-runtime-conversion-wiring'
import { requiredString } from './tavrod-runtime-lifecycle-handlers'

export function registerTavrodRuntimeConversionHandlers(getUserDataPath: () => string): void {
  ipcMain.handle(
    'runtimeEnvironments:convertSshHostToManagedTavrod',
    (
      _event,
      args: { sshTargetId: string; name: string }
    ): Promise<TavrodManagedConversionResult> => {
      return convertSshTargetToManagedTavrod(getUserDataPath(), {
        sshTargetId: requiredString(args?.sshTargetId, 'SSH target'),
        name: requiredString(args?.name, 'Server name'),
        ...conversionCollaborators()
      })
    }
  )
  ipcMain.handle(
    'runtimeEnvironments:listPendingTavrodMigrations',
    (): TavrodManagedPendingMigrationRow[] => listPendingManagedTavrodMigrations(getUserDataPath())
  )
}
