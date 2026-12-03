import type { TavrodManagedStopRequest } from '../../../../shared/remote-runtime/tavrod-lifecycle/tavrod-stop-request'
import { persistTavrodDaemonRetirementRecord } from './tavrod-completed-stop-receipt'
import type { TavrodDaemonRetirement } from '../../daemon/tavrod-daemon-retirement'
import { stopTavrodAutomationScheduler } from '../../host-runtime/tavrod-automations'
import { holdTavrodTerminalAdmissionUntilExit } from './tavrod-stop-terminal-admission'

// Keep daemon imports lazy so entry loading cannot initialize native code.
async function retireLazily(): Promise<TavrodDaemonRetirement> {
  const { retireTavrodDaemonIfIdle } = await import('../../daemon/tavrod-daemon-retirement')
  return retireTavrodDaemonIfIdle()
}

/** Record managed-stop outcomes without vetoing the stop. */
export async function prepareTavrodManagedStop(
  request: TavrodManagedStopRequest,
  retire: () => Promise<TavrodDaemonRetirement> = retireLazily,
  stopAutomations: () => void = stopTavrodAutomationScheduler,
  holdTerminalAdmission: () => void = holdTavrodTerminalAdmissionUntilExit
): Promise<void> {
  // Fence spawns before potentially slow daemon retirement.
  holdTerminalAdmission()
  // Stop dispatch before census so new runs cannot race shutdown.
  stopAutomations()
  if (!request.retireIdleDaemon) {
    return
  }
  const outcome = await retire().catch((error: unknown): TavrodDaemonRetirement => ({
    retirement: 'unverifiable',
    liveSessions: null,
    reason: `Retirement failed: ${error instanceof Error ? error.message : String(error)}`
  }))
  try {
    persistTavrodDaemonRetirementRecord(request, outcome)
  } catch (error) {
    // Missing retirement records remain unverifiable to the completion reader.
    console.error('[tavrod] could not record daemon retirement:', error)
  }
}
