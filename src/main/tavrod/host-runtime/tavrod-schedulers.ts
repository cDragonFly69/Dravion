import type { Store } from '../../persistence/loading-store/store'
import type { TavroRuntimeService } from '../../runtime/tavro-runtime'
import { startWorkspaceCleanupRunner } from '../../workspaces/cleanup/workspace-cleanup-runner-startup'
import { getWorkspaceCleanupRunner } from '../../workspaces/cleanup/workspace-cleanup-runner-registry'
import { tavrodAutomationsKeepHostBusy, startTavrodAutomations } from './tavrod-automations'
import type { TavrodUsageClients } from './tavrod-usage-service'

/** The host's own background jobs: automation schedules and workspace cleanup rules. */
export function startTavrodSchedulers(
  runtime: TavroRuntimeService,
  store: Store,
  usage: TavrodUsageClients,
  registerCleanup: (cleanup: () => void) => void
): void {
  startTavrodAutomations(runtime, store, usage, registerCleanup)
  const cleanupRunner = startWorkspaceCleanupRunner(runtime, store)
  registerCleanup(() => cleanupRunner?.stop())
}

/** A cleanup run mid-removal must finish before idle exit, like a pending automation run. */
export function tavrodSchedulersKeepHostBusy(runtime: TavroRuntimeService, store: Store): boolean {
  return (
    tavrodAutomationsKeepHostBusy(store) || getWorkspaceCleanupRunner(runtime)?.isRunning() === true
  )
}
