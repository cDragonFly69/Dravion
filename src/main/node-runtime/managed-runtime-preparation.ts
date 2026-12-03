import { waitForPromiseWithSignal } from '../../shared/concurrency/abort-signal-reason'
import type { ManagedRuntimeOperation } from '../../shared/agent-launch/installation/managed-runtime-install'
import type { ManagedRuntimeInstallation } from './managed-runtime-installation'

/** Cancelling a caller's wait leaves the shared installation available to other callers. */
export async function ensureManagedRuntimeInstalled(
  installation: ManagedRuntimeInstallation,
  signal: AbortSignal
): Promise<void> {
  signal.throwIfAborted()
  const installed = await waitForPromiseWithSignal(installation.status(false), signal)
  signal.throwIfAborted()
  if (installed.source) {
    return
  }
  const started = installation.install()
  let unsubscribe = () => {}
  const finished = new Promise<ManagedRuntimeOperation>((resolve, reject) => {
    const observe = () => {
      void installation.status(false).then(({ operation }) => {
        if (
          operation?.id === started.id &&
          ['succeeded', 'failed', 'cancelled'].includes(operation.phase)
        ) {
          resolve(operation)
        }
      }, reject)
    }
    unsubscribe = installation.subscribe(observe)
    observe()
  })
  try {
    const outcome = await waitForPromiseWithSignal(finished, signal)
    signal.throwIfAborted()
    if (outcome.phase !== 'succeeded') {
      throw new Error(
        outcome.error ??
          (outcome.phase === 'cancelled'
            ? 'Runtime installation was cancelled. Start sign-in again to retry.'
            : 'The runtime could not be installed. Try again.')
      )
    }
  } finally {
    unsubscribe()
  }
}
