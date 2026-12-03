// Resumed stale holders must prove their generation on-host before every step, preventing writes or release under a successor's fence.
import { AsyncLocalStorage } from 'node:async_hooks'
import { quotePosixShell } from '../../../shared/shell/launch/shell-argument-quoting'
import { isSshCommandExitError } from '../../ssh/remote-exec/remote-exec-command'

export const TAVROD_FENCE_OWNER_FILENAME = '.tavro-fence-owner'
export const TAVROD_FENCE_LOST_MARKER = '__TAVROD_FENCE_LOST__'
/** EX_TEMPFAIL: this superseded generation cannot retry its step. */
export const TAVROD_FENCE_LOST_EXIT = 75

export type TavrodFence = { lockDir: string; token: string }

const scope = new AsyncLocalStorage<TavrodFence>()

export function runWithTavrodFence<T>(fence: TavrodFence, run: () => Promise<T>): Promise<T> {
  return scope.run(fence, run)
}

export function currentTavrodFence(): TavrodFence | null {
  return scope.getStore() ?? null
}

export class TavrodFenceLostError extends Error {
  constructor() {
    super(
      "This run's activation fence was taken over by another run, so it stopped before changing the host."
    )
    this.name = 'TavrodFenceLostError'
  }
}

export function posixTavrodFenceOwnedTest(fence: TavrodFence): string {
  const owner = quotePosixShell(
    `${fence.lockDir.replace(/\/+$/u, '')}/${TAVROD_FENCE_OWNER_FILENAME}`
  )
  return `[ "$(cat ${owner} 2>/dev/null)" = ${quotePosixShell(fence.token)} ]`
}

export function posixTavrodFenceGuard(fence: TavrodFence): string {
  return `${posixTavrodFenceOwnedTest(fence)} || { echo ${TAVROD_FENCE_LOST_MARKER}; exit ${TAVROD_FENCE_LOST_EXIT}; };`
}

/** Use exit status and stdout; error messages quote commands containing the marker even when no guard failed. */
export function isTavrodFenceLost(error: unknown): boolean {
  if (!isSshCommandExitError(error)) {
    return false
  }
  // `powershell -Command` reports any nonzero native exit as 1.
  const exited = error.exitCode === TAVROD_FENCE_LOST_EXIT || error.exitCode === 1
  return exited && error.stdout.trim().split(/\r?\n/u).at(-1) === TAVROD_FENCE_LOST_MARKER
}
