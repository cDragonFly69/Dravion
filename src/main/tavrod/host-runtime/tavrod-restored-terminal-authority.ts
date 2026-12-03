import { TAVRO_LAYOUT_OWNER_IS_MAIN } from '../../../shared/workspace-layout/layout-owner-switch'
import type { TavroRuntimeService } from '../../runtime/tavro-runtime'
import type { TavrodFeatureReadiness } from '../../runtime/rpc/startup/tavrod-readiness'
import { placeUnshownLiveTerminalsBestEffort } from '../../runtime/terminal/adoption/unshown-live-terminal-placement'
import type { createTavrodStartupTiming } from '../diagnostics/tavrod-startup-timing'

/** Restored orchestration authority, the legacy terminal reconcile and unshown placement, in order. */
export async function restoreTavrodTerminalAuthority(
  runtime: TavroRuntimeService,
  timed: ReturnType<typeof createTavrodStartupTiming>['time'],
  readiness: TavrodFeatureReadiness
): Promise<void> {
  await timed('orchestration', () => runtime.refreshRestoredOrchestrationAuthority())
  readiness.open('orchestration')
  // Terminal inventory stays on the critical path: no latch, every client needs it at connect.
  await timed('reconcile-terminals', () => runtime.reconcileLegacyWorkerTerminals())
  // Off the critical path: it waits for chat continuations and reports what they left.
  void runtime.reportWorkerStopsAcrossRestartOnce()
  if (TAVRO_LAYOUT_OWNER_IS_MAIN) {
    await placeUnshownLiveTerminalsBestEffort(runtime)
  }
  readiness.open('unshownPlacement')
}
