import { recordUpdaterLifecycle } from '../updater-lifecycle-diagnostics'
import { PRE_QUIT_CLEANUP_TIMEOUT_MS, REQUIRED_PRE_QUIT_CLEANUP_TIMEOUT_MS } from './updater-state'

type PreQuitCleanupFailureMode = 'continue' | 'abort'

export async function runUpdaterPreQuitCleanup(
  cleanup: (() => void | Promise<void>) | null,
  failureMode: PreQuitCleanupFailureMode
): Promise<void> {
  if (!cleanup) {
    return
  }

  const timeoutMs =
    failureMode === 'abort' ? REQUIRED_PRE_QUIT_CLEANUP_TIMEOUT_MS : PRE_QUIT_CLEANUP_TIMEOUT_MS
  let timeout: ReturnType<typeof setTimeout> | null = null
  const cleanupResult = Promise.resolve()
    .then(() => cleanup())
    .catch((error) => {
      recordUpdaterLifecycle(
        'pre_quit_cleanup_failed',
        { errorType: error instanceof Error ? error.name : typeof error },
        {
          level: 'warn',
          message:
            failureMode === 'abort'
              ? 'Pre-quit cleanup failed; aborting update install'
              : 'Pre-quit cleanup failed; continuing update install'
        }
      )
      if (failureMode === 'abort') {
        throw error
      }
    })
  const timeoutResult = new Promise<'timeout'>((resolve) => {
    timeout = setTimeout(() => resolve('timeout'), timeoutMs)
  })

  try {
    const result = await Promise.race([cleanupResult.then(() => 'done' as const), timeoutResult])
    if (result === 'timeout') {
      recordUpdaterLifecycle(
        'pre_quit_cleanup_timeout',
        { timeoutMs },
        {
          level: 'warn',
          message:
            failureMode === 'abort'
              ? `Pre-quit cleanup exceeded ${timeoutMs}ms; aborting update install`
              : `Pre-quit cleanup exceeded ${timeoutMs}ms; continuing update install`
        }
      )
      if (failureMode === 'abort') {
        throw new Error(`Pre-quit cleanup exceeded ${timeoutMs}ms before update install`)
      }
    }
  } finally {
    if (timeout) {
      clearTimeout(timeout)
    }
  }
}
